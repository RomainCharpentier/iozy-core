package com.iozycore.comic.bnf;

import com.iozycore.core.domain.shared.Barcodes;
import com.iozycore.core.metadata.MetadataCandidate;
import com.iozycore.core.metadata.SourceUnavailableException;
import com.iozycore.core.metadata.general.BnfRecords;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfSystemProperty;
import tools.jackson.databind.ObjectMapper;

import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.util.Collection;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import java.util.TreeSet;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.function.Predicate;
import java.util.stream.Collectors;
import java.util.stream.IntStream;
import java.util.stream.Stream;

/**
 * Builds the comics shipped with the app, catalogue/known-comics.json, out of scripts/socle/bd.txt and the BnF (open
 * licence), with the rules of the app. An album the BnF leaves out of its series, or gives another number, is named in
 * scripts/socle/albums.txt: its barcodes are those of the books of this title by the same authors. The barcodes it lacks, or
 * puts on the wrong album, are in scripts/socle/codes.txt, each with the page it was read on. Not a test: it runs only when
 * asked, {@code -Dtest=KnownComicsBuilder -Dknown.comics=out.json}. Every answer of the BnF is kept next to it: another run asks nothing twice, and nothing at all
 * with {@code -Dknown.comics.offline=true}, to see what a change of the rules does.
 */
@EnabledIfSystemProperty(named = "known.comics", matches = ".+")
class KnownComicsBuilder {

    private final ObjectMapper json = new ObjectMapper();
    /** By series, the albums of albums.txt: "series | number | title". */
    private static final Map<String, Map<Integer, String>> NAMED = new TreeMap<>();
    /** The series with a line "series | * |": the albums named there are all of them, whatever the BnF says. */
    private static final Set<String> WHOLE = new TreeSet<>();

    /** A line of bd.txt: title | other names at the BnF ~ author. A name "=cb34308641m" is the record itself. */
    record Line(String title, List<String> names, String author, String signed) {
    }

    static Line line(String text) {
        String[] author = text.split(" ~ ", 2);
        List<String> names = List.of(author[0].split("\\s*\\|\\s*"));
        return new Line(names.get(0), names, author.length == 2 ? ComicSeries.key(author[1]) : "", author.length == 2 ? author[1] : "");
    }

    @Test
    void build() throws Exception {
        Path out = Path.of(System.getProperty("known.comics"));
        Path answers = Files.createDirectories(Path.of(out + ".answers"));
        List<Line> lines = Files.readAllLines(Path.of("scripts/socle/bd.txt")).stream()
                .filter(text -> !text.isBlank() && !text.startsWith("#")).map(KnownComicsBuilder::line)
                .collect(Collectors.toMap(line -> ComicSeries.key(line.title()), line -> line, (one, same) -> one, LinkedHashMap::new))
                .values().stream().toList();
        for (String text : Files.readAllLines(Path.of("scripts/socle/albums.txt"))) {
            if (!text.isBlank() && !text.startsWith("#")) {
                String[] album = text.split("\\s*\\|\\s*", 3);
                if (album[1].equals("*")) {
                    WHOLE.add(ComicSeries.key(album[0]));
                    continue;
                }
                NAMED.computeIfAbsent(ComicSeries.key(album[0]), key -> new TreeMap<>()).put(Integer.valueOf(album[1]), album[2]);
            }
        }
        Map<String, BnfRecords.BnfRecord> read = new ConcurrentHashMap<>();
        BnfComics bnf = new BnfComics(null, new KnownAlbums(new ObjectMapper().createObjectNode())) {
            @Override
            BnfRecords.Page ask(String query, int start) {
                // The record of a series was read a moment ago, with the answer that found it.
                BnfRecords.BnfRecord seen = read.get(query.replaceFirst("^bib.persistentid any \"ark:/12148/(\\w+)\"$", "$1"));
                if (seen != null) {
                    return new BnfRecords.Page(1, List.of(seen));
                }
                BnfRecords.Page page = BnfRecords.parse(kept(answers, query, start));
                page.records().forEach(record -> read.put(record.id(), record));
                return page;
            }

            @Override
            int most() {
                return 1000;
            }

            @Override
            Map<String, String> covers(Collection<String> isbns) {
                return Map.of();
            }
        };
        Map<String, Map<String, Object>> series = new TreeMap<>();
        // Two at a time: the BnF answers 429 to a third.
        try (ExecutorService twoAtATime = Executors.newFixedThreadPool(2)) {
            for (Future<Map<String, Object>> answer : twoAtATime.invokeAll(lines.stream()
                    .map(line -> (Callable<Map<String, Object>>) () -> {
                        try {
                            return read(bnf, line);
                        } catch (SourceUnavailableException e) {
                            System.out.println("COMIC ! " + line.title() + " not read: " + e.getMessage());
                            return Map.of();
                        }
                    }).toList())) {
                Map<String, Object> one = answer.get();
                if (one.containsKey("id")) {
                    series.putIfAbsent((String) one.remove("id"), one);
                }
            }
        }
        addNoted(series.values(), noted(Files.readAllLines(Path.of("scripts/socle/codes.txt"))));
        // One code for two books: nobody knows which one is right, neither keeps it.
        Map<String, Long> uses = series.values().stream().flatMap(KnownComicsBuilder::albums).flatMap(album -> codes(album).stream()).collect(Collectors.groupingBy(code -> code, Collectors.counting()));
        uses.entrySet().stream().filter(code -> code.getValue() > 1).forEach(code -> {
            System.out.println("COMIC # " + code.getKey() + " names several books");
            series.values().stream().flatMap(KnownComicsBuilder::albums)
                    .forEach(album -> setCodes(album, codes(album).stream().filter(one -> !one.equals(code.getKey())).toList()));
        });
        Files.writeString(out, series.entrySet().stream().map(one -> json.writeValueAsString(one.getKey()) + ": "
                + json.writeValueAsString(one.getValue())).collect(Collectors.joining(",\n", "{\n", "\n}\n")));
    }

    /** A line of codes.txt: series | number | code | where it was read. "-978…" is not the code of this album. */
    record Noted(String series, int number, String code, boolean wrong) {
    }

    static List<Noted> noted(List<String> lines) {
        return lines.stream().filter(line -> !line.isBlank() && !line.startsWith("#")).map(line -> {
            String[] parts = line.split("\\s*\\|\\s*");
            String code = parts.length == 4 ? parts[2].replaceFirst("^-", "") : "";
            if (Barcodes.normalize(code).filter(code::equals).isEmpty()) {
                throw new IllegalStateException("codes.txt: " + line);
            }
            return new Noted(parts[0], Integer.parseInt(parts[1]), code, parts[2].startsWith("-"));
        }).sorted(Comparator.comparing(line -> !line.wrong())).toList();
    }

    /** A barcode read on the page of a book is that book's, whatever the BnF says. A line that changes nothing stops the build. */
    static void addNoted(Collection<Map<String, Object>> series, List<Noted> lines) {
        for (Noted line : lines) {
            Map<String, Object> album = series.stream().filter(one -> one.get("title").equals(line.series())).flatMap(KnownComicsBuilder::albums)
                    .filter(one -> one.get("number").equals(line.number())).findFirst()
                    .orElseThrow(() -> new IllegalStateException("codes.txt: no such album: " + line));
            List<Map<String, Object>> holders = series.stream().flatMap(KnownComicsBuilder::albums).filter(one -> codes(one).contains(line.code())).toList();
            if (line.wrong() ? !holders.contains(album) : holders.equals(List.of(album))) {
                throw new IllegalStateException("codes.txt: nothing to do for " + line);
            }
            holders.stream().filter(one -> one == album == line.wrong()).forEach(one -> {
                System.out.println("COMIC - " + line.code() + " is not " + one.get("number") + " " + one.get("title") + ", for " + line);
                setCodes(one, codes(one).stream().filter(code -> !code.equals(line.code())).toList());
            });
            if (!line.wrong() && !holders.contains(album)) {
                setCodes(album, Stream.concat(codes(album).stream(), Stream.of(line.code())).toList());
            }
        }
    }

    private static void setCodes(Map<String, Object> album, List<String> codes) {
        if (codes.isEmpty()) {
            album.remove("codes");
        } else {
            album.put("codes", codes);
        }
    }

    @SuppressWarnings("unchecked")
    private static Stream<Map<String, Object>> albums(Map<String, Object> series) {
        return ((List<Map<String, Object>>) series.get("albums")).stream();
    }

    @SuppressWarnings("unchecked")
    private static List<String> codes(Map<String, Object> album) {
        return (List<String>) album.getOrDefault("codes", List.of());
    }

    /** "Largo Winch" and "Nestor Burma" were novels first, and the BnF files both under one name: their publishers tell. */
    private static final Predicate<String> NOVEL = code -> code.matches("978(?:22[68]5|2264|22850|27152).*");

    private static Map<String, Object> read(BnfComics bnf, Line line) {
        boolean whole = WHOLE.contains(ComicSeries.key(line.title()));
        String record = line.names().stream().filter(name -> name.startsWith("=")).map(name -> name.substring(1)).findFirst().orElse(null);
        for (String name : line.names()) {
            List<MetadataCandidate> found = record == null ? bnf.search(name) : List.of(new MetadataCandidate("BNF", record, name, null,
                    Map.of("author", line.signed()), null));
            MetadataCandidate work = found.stream().filter(one -> ComicSeries.key(one.title()).equals(ComicSeries.key(name)))
                    .filter(one -> line.author().isEmpty() || ComicSeries.key(String.valueOf(one.attributes().get("author"))).contains(line.author()))
                    .findFirst().orElse(null);
            if (work == null) {
                System.out.println("COMIC ? " + line.title() + " | " + name + " | " + found.stream().limit(6)
                        .map(one -> one.title() + " (" + one.attributes().get("author") + ")").toList());
                continue;
            }
            Map<Integer, ComicAlbum> byNumber = new TreeMap<>();
            Map<Integer, String> names = NAMED.getOrDefault(ComicSeries.key(line.title()), Map.of());
            if (record == null) {
                bnf.albumsOf(work.externalId()).stream().filter(album -> !whole || names.containsKey(album.number()))
                        .forEach(album -> byNumber.put(album.number(), album));
            }
            names.forEach((number, title) -> {
                if (!byNumber.containsKey(number) || !ComicSeries.key(byNumber.get(number).title()).equals(ComicSeries.key(title))) {
                    byNumber.remove(number);
                    ComicAlbum album = named(bnf, line.title(), work, byNumber.values(), number, title);
                    // "Okko" 1 and 2 are both "Le Cycle de l'eau".
                    byNumber.put(number, new ComicAlbum(number, title, album.codes().stream()
                            .filter(code -> byNumber.values().stream().noneMatch(other -> other.codes().contains(code))).toList(),
                            album.year(), album.publisher(), null));
                }
            });
            // The old printings of "Buck Danny" are only found by the title of each album.
            byNumber.replaceAll((number, album) -> {
                if (!album.codes().isEmpty() || names.containsKey(number)) {
                    return album;
                }
                List<String> codes = named(bnf, line.title(), work, byNumber.values(), number, album.title()).codes().stream()
                        .filter(code -> byNumber.values().stream().noneMatch(other -> other.codes().contains(code))).toList();
                return new ComicAlbum(number, album.title(), codes, album.year(), album.publisher(), album.coverUrl());
            });
            byNumber.replaceAll((number, album) -> album.codes().stream().noneMatch(NOVEL) ? album : new ComicAlbum(number, album.title(),
                    album.codes().stream().filter(NOVEL.negate()).toList(), "", album.publisher(), album.coverUrl()));
            List<ComicAlbum> albums = List.copyOf(byNumber.values());
            if (albums.isEmpty()) {
                System.out.println("COMIC ? " + line.title() + " has no numbered album");
                return Map.of();
            }
            int last = albums.stream().mapToInt(ComicAlbum::number).max().orElse(0);
            List<Integer> holes = IntStream.rangeClosed(1, last).filter(n -> albums.stream().noneMatch(album -> album.number() == n)).boxed().toList();
            System.out.println("COMIC = " + line.title() + " | " + work.title() + " | " + work.attributes().get("author") + " | "
                    + work.attributes().get("startYear") + " | " + albums.size() + "/" + last + " holes " + holes + " without code "
                    + albums.stream().filter(album -> album.codes().isEmpty()).count());
            Map<String, Object> kept = new LinkedHashMap<>();
            kept.put("id", work.externalId());
            kept.put("title", line.title());
            if (line.names().size() > 1 && record == null) {
                kept.put("also", line.names().subList(1, line.names().size()));
            }
            if (whole) {
                kept.put("whole", true);
            }
            List.of("author", "publisher", "startYear").forEach(key -> {
                if (work.attributes().get(key) != null) {
                    kept.put(key, work.attributes().get(key));
                }
            });
            // The record of "XIII" says 2003, its first album 1984.
            Stream.concat(Stream.ofNullable((String) kept.get("startYear")), albums.stream().map(ComicAlbum::year).filter(year -> !year.isEmpty()))
                    .min(Comparator.naturalOrder()).ifPresent(year -> kept.put("startYear", year));
            kept.put("albums", albums.stream().map(album -> {
                Map<String, Object> one = new LinkedHashMap<>();
                one.put("number", album.number());
                one.put("title", album.title());
                one.put("codes", album.codes());
                one.put("year", album.year());
                one.put("publisher", album.publisher());
                one.put("cover", album.coverUrl() == null ? "" : album.coverUrl());
                one.values().removeIf(value -> "".equals(value) || List.of().equals(value));
                return one;
            }).toList());
            return kept;
        }
        return Map.of();
    }

    /** An album known by its title: the barcodes are those of its printings, the last one first. */
    private static List<BnfRecords.BnfRecord> printed(BnfRecords.Page page, String series, String title) {
        // A book sold in French: "Le Fils d'Astérix" is a language course too, and a part work of the press.
        return page.records().stream().filter(one -> ComicSeries.isAlbum(one) && one.code().matches("(9782|97910).+")
                        && (one.language().isEmpty() || one.language().equals("fre"))
                        && Stream.of(one.title(), one.part().replaceFirst("^(?i)(?:tome|vol\\.?|t\\.?)? ?\\d+ ?", ""), one.subtitle()).anyMatch(text -> same(series, ComicSeries.key(text), ComicSeries.key(title))))
                .sorted(Comparator.comparing(BnfRecords.BnfRecord::year).reversed()).toList();
    }

    private static ComicAlbum named(BnfComics bnf, String series, MetadataCandidate work, Collection<ComicAlbum> others, int number, String title) {
        if (title.isEmpty()) {
            return new ComicAlbum(number, title, List.of(), "", "", null);
        }
        String authors = String.valueOf(work.attributes().get("author"));
        String name = ComicSeries.key(series.replaceFirst(" \\(.*", ""));
        Set<String> publishers = others.stream().flatMap(album -> album.codes().stream()).map(KnownComicsBuilder::publisher).collect(Collectors.toSet());
        // "Le Cheval de Troie", "Le Banquet": many books bear the title of an album. This one names the series, or comes from
        // its publisher (the authors change: "Kriss de Valnor" 6), or has its author, by the whole name, and pictures.
        Predicate<BnfRecords.BnfRecord> ofTheSeries = one -> (" " + ComicSeries.key(one.series()) + " ").contains(" " + name + " ")
                || !ComicSeries.key(one.title()).equals(name) && (" " + ComicSeries.key(one.title()) + " ").contains(" " + name + " ")
                || !one.series().isEmpty() && (" " + name + " ").contains(" " + ComicSeries.key(one.series()) + " ") // "Corto"
                || (one.number() == null || one.number() == number) // "Michel Brazier" 3 is not "La Jeunesse de Blueberry" 7
                && (publishers.contains(publisher(one.code())) || one.content().contains("sti")
                        && one.authors().stream().anyMatch(List.of(authors.split(", "))::contains));
        List<BnfRecords.BnfRecord> printings = printed(bnf.ask(BnfComics.titled(title) + " and bib.author any \"" + BnfRecords.words(authors) + "\"", 1), name, title)
                .stream().filter(ofTheSeries).toList();
        if (printings.isEmpty()) {
            // "XIII" has other authors since its 20th album: then the name of the series says it is the right book.
            printings = printed(bnf.ask(BnfComics.titled(name + " " + title), 1), name, title).stream().filter(ofTheSeries).toList();
        }
        System.out.println("COMIC + " + series + " " + number + " " + title + " " + printings.stream()
                .map(one -> one.code() + " " + one.authors() + " " + one.title() + " " + one.publisher() + " " + one.year() + " " + one.series() + " " + one.number()).toList());
        return new ComicAlbum(number, title, printings.stream().map(BnfRecords.BnfRecord::code).distinct().toList(),
                printings.isEmpty() ? "" : printings.getLast().year(), printings.isEmpty() ? "" : printings.getFirst().publisher(), null);
    }

    /** The start of a French barcode, up to its publisher: a small one has a long number (the ranges of the ISBN agency). */
    private static String publisher(String code) {
        int country = code.startsWith("97910") ? 5 : 4;
        int range = Integer.parseInt(code.substring(country, country + 2));
        return code.substring(0, country + (range < 20 ? 2 : range >= 35 && range < 40 ? 5 : range < 70 ? 3 : range < 84 ? 4 : range < 90 ? 5 : range < 95 ? 6 : 7));
    }

    /** "Achille Talon et le trésor de Virgule" is "Le Trésor de Virgule", but "Les Combats d'Agrippine" is not "Agrippine". */
    static boolean same(String series, String one, String other) {
        return one.equals(other) || !one.equals(series) && !other.equals(series) && Math.min(one.length(), other.length()) >= 8 && (one.endsWith(" " + other) || other.endsWith(" " + one));
    }

    private static String kept(Path answers, String query, int start) {
        Path file = answers.resolve(UUID.nameUUIDFromBytes((query + start).getBytes()) + ".xml");
        try {
            for (int tries = 0; !Files.exists(file); tries++) {
                try {
                    if (Boolean.getBoolean("known.comics.offline")) {
                        tries = 10;
                        throw new SourceUnavailableException("not asked yet");
                    }
                    Files.writeString(file, BnfRecords.answer(query, start, 100, Duration.ofSeconds(60)));
                } catch (SourceUnavailableException e) {
                    if (tries == 10) {
                        throw e;
                    }
                    System.out.println("COMIC wait " + e.getMessage());
                    Thread.sleep(30_000);
                }
            }
            return Files.readString(file);
        } catch (java.io.IOException | InterruptedException e) {
            throw new IllegalStateException(e);
        }
    }
}
