package com.iozycore.comic.bnf;

import com.iozycore.core.domain.shared.TexteRecherche;
import com.iozycore.core.metadata.general.BnfRecords.BnfRecord;

import java.util.ArrayList;
import java.util.Collection;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.TreeMap;
import java.util.TreeSet;
import java.util.function.Predicate;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/**
 * One series of comics read out of the records of the BnF, which has one record per publisher, per
 * reprint and per special edition of a same series, and one per printing of a same album.
 *
 * @param title   without "Une aventure de"
 * @param id      one of its records, "cb34307115f": what the catalogue keeps
 * @param records every record it is made of
 * @param alone   told in one album, its records are the printings
 */
public record ComicSeries(String title, String id, List<BnfRecord> records, boolean alone) {

    private static final Pattern PREFIX = Pattern.compile("(?i)^(?:une aventure|(?:les )?aventures) (?:de la |de |du |des |d['’] ?)(?=\\S)");
    private static final Pattern ARTICLE = Pattern.compile("^(?:le|la|les|l) (?=\\S)");
    /** An edition for collectors, with its own numbers. */
    private static final Pattern SPECIAL = Pattern.compile("luxe|limit|integr|double|special|millesim|collector|anniv|tirage|"
            + "petit|grand format|noir et blanc|compact");
    /** Several albums in one book: "Achille Talon, l'intégrale", "L'intégrale Barbe-Rouge". Its barcode is none of theirs. */
    private static final Pattern COLLECTED = Pattern.compile("\\bintegrales?\\b");
    /** They date an album, but some of them never became one: "Le Vagabond des limbes" 32. */
    private static final String DRAWINGS = "planches originales";
    /** The book clubs and the press renumber the series they sell again. */
    private static final Pattern CLUB = Pattern.compile("france loisirs|hachette collect|j ai lu|altaya|atlas|niffle|figaro|"
            + "le soir|de agostini|rombaldi|noyelles|succes du livre|le monde|caraib");
    private static final Pattern MANGA = Pattern.compile("manga|sh[oô]nen|seinen|sh[oô]jo|manhwa|webtoon|kbooks");
    private static final Set<String> ASIA = Set.of("jpn", "kor", "chi");
    /** The BnF's class for children's books. */
    private static final String CHILDREN = "809";
    /** Further than this after the last one, a number is a mistake ("987"). */
    private static final int WIDEST_GAP = 10;

    /** The series among these records, those with the most records first. */
    static List<ComicSeries> among(List<BnfRecord> records) {
        return group(records.stream().filter(record -> record.subtitle().isEmpty() && isFrench(record) && drawn(record) && ordinary(record)).toList(), false);
    }

    /** The comics told in one album. */
    static List<ComicSeries> oneShots(List<BnfRecord> records) {
        return group(records.stream().filter(record -> record.seriesId().isEmpty() && record.number() == null
                && isComic(record) && ordinary(record)).toList(), true);
    }

    /** A drawn book the BnF files with the comics; an album of a series it did not file is one too. */
    static boolean isComic(BnfRecord record) {
        return drawn(record) && (filedAsComic(record) || record.subjects().isEmpty() && record.number() != null);
    }

    private static boolean filedAsComic(BnfRecord record) {
        return record.subjects().stream().anyMatch(subject -> subject.matches("80[35]|823") || subject.startsWith("741.5"));
    }

    private static boolean drawn(BnfRecord record) {
        return record.content().contains("sti") && !record.content().contains("tdi") && !ASIA.contains(record.original())
                && !MANGA.matcher(TexteRecherche.normaliser(record.series())).find();
    }

    static boolean ordinary(BnfRecord record) {
        return !SPECIAL.matcher(TexteRecherche.normaliser(record.statement())).find()
                && !CLUB.matcher(TexteRecherche.normaliser(record.publisher())).find();
    }

    /** A printing of one album, as sold. */
    static boolean isAlbum(BnfRecord record) {
        return ofOneAlbum(record) && !TexteRecherche.normaliser(record.subtitle()).contains(DRAWINGS);
    }

    private static boolean ofOneAlbum(BnfRecord record) {
        return ordinary(record) && !COLLECTED.matcher(TexteRecherche.normaliser(record.subtitle() + " " + record.series())).find();
    }

    /** One title by other people is another series. */
    private static List<ComicSeries> group(List<BnfRecord> records, boolean alone) {
        List<List<BnfRecord>> groups = new ArrayList<>();
        for (BnfRecord record : records) {
            groups.stream().filter(group -> key(group.get(0).title()).equals(key(record.title())) && group.stream()
                            .anyMatch(other -> record.authors().isEmpty() || other.authors().isEmpty()
                                    || other.authors().stream().anyMatch(record.authors()::contains)))
                    .findFirst().orElseGet(() -> {
                        groups.add(new ArrayList<>());
                        return groups.get(groups.size() - 1);
                    }).add(record);
        }
        return groups.stream().sorted(Comparator.comparingInt((List<BnfRecord> group) -> -group.size()))
                .map(group -> new ComicSeries(mostGiven(group.stream().map(record -> shortTitle(record.title()))),
                        // The oldest record: a new one must not give the series another id.
                        group.stream().map(BnfRecord::id).min(Comparator.naturalOrder()).orElseThrow(), group, alone)).toList();
    }

    /** What two writings of a title share: "Une aventure d'Astérix" and "Astérix", "Ernest & Rebecca" and "Ernest et Rebecca". */
    static String key(String title) {
        return ARTICLE.matcher(TexteRecherche.normaliser(shortTitle(title).replace("&", " et ").replace("œ", "oe").replace("Œ", "Oe"))).replaceFirst("");
    }

    private static String shortTitle(String title) {
        return capital(PREFIX.matcher(title).replaceFirst(""));
    }

    boolean has(String recordId) {
        return records.stream().anyMatch(record -> digits(record).equals(recordId) || record.id().equals(recordId));
    }

    private static String digits(BnfRecord record) {
        return record.id().length() < 10 ? record.id() : record.id().substring(2, 10);
    }

    List<String> authors() {
        return records.stream().flatMap(record -> record.authors().stream()).distinct().toList();
    }

    String startYear() {
        return records.stream().map(BnfRecord::year).filter(year -> !year.isEmpty()).min(Comparator.naturalOrder()).orElse("");
    }

    String publisher() {
        return capital(mostGiven(records.stream().map(BnfRecord::publisher)));
    }

    private static String mostGiven(Stream<String> texts) {
        return texts.filter(text -> !text.isEmpty()).collect(Collectors.groupingBy(text -> text, Collectors.counting())).entrySet().stream()
                .min(Comparator.comparingLong((Map.Entry<String, Long> text) -> -text.getValue()).thenComparing(text -> text.getKey().length())
                        .thenComparing(Map.Entry::getKey)).map(Map.Entry::getKey).orElse("");
    }

    private static String capital(String text) {
        return text.isEmpty() ? "" : text.substring(0, 1).toUpperCase() + text.substring(1);
    }

    /**
     * Its albums, by number. The record with the most albums numbers the series; another one only fills the
     * holes, and only when it gives the same titles to the same numbers: two publishers numbered Lucky Luke apart.
     */
    List<ComicAlbum> albums(List<BnfRecord> printings) {
        if (alone) {
            return List.of(album(1, records));
        }
        // One record of the BnF holds several writings of a title: "Yoko Tsuno", "Yoko Tsuno électronicienne".
        Set<String> mine = printings.stream().filter(printing -> !printing.seriesId().isEmpty() && (has(printing.seriesId())
                || drawn(printing) && names(printing))).map(BnfRecord::seriesId).collect(Collectors.toSet());
        // The eighty picture books of "Les Sisters, la série TV". One album filed there by mistake is still the series'.
        Set<String> comics = printings.stream().filter(ComicSeries::filedAsComic).map(BnfRecord::seriesId).collect(Collectors.toSet());
        // The old printings of a drawn series are filed as plain text: its own record is enough.
        List<BnfRecord> french = printings.stream().filter(printing -> isFrench(printing)
                && !(printing.subjects().contains(CHILDREN) && !comics.contains(printing.seriesId()))
                && (mine.contains(printing.seriesId()) || drawn(printing) || names(printing) && !printing.seriesId().isEmpty())).toList();
        List<Map<Integer, ComicAlbum>> agreeing = agreeing(
                numbered(french, printing -> mine.contains(printing.seriesId()) || names(printing) && drawn(printing)),
                // "Les aventures du grand vizir Iznogoud": another name, believed only for the titles it shares.
                numbered(french, printing -> !mine.contains(printing.seriesId()) && !names(printing)
                        && longerName(printing)),
                numbered(french, this::names));
        Map<Integer, ComicAlbum> kept = new TreeMap<>(merged(agreeing, false));
        kept.keySet().retainAll(following(kept.keySet()));
        // An album only known by a special edition still exists: its title is right, its barcode is not the one sold.
        int end = following(kept.keySet()).stream().mapToInt(Integer::intValue).max().orElse(0);
        merged(agreeing, true).forEach((number, album) -> {
            if (number < end) {
                kept.putIfAbsent(number, album);
            }
        });
        // "Les aventures de Buck Danny", filed as plain text: an album of the same title there is the same book.
        List<BnfRecord> sold = printings.stream().filter(printing -> ofOneAlbum(printing) && (french.contains(printing)
                || isFrench(printing) && longerName(printing))).toList();
        return withoutSharedTitle(kept.values().stream().map(album -> withOtherPrintings(album, kept.values(), sold)).toList());
    }

    /** "Rahan, fils des âges farouches", 26 times: what most albums bear is the subtitle of the series. */
    private static List<ComicAlbum> withoutSharedTitle(List<ComicAlbum> albums) {
        Map<String, Long> bearing = albums.stream().collect(Collectors.groupingBy(ComicAlbum::title, Collectors.counting()));
        return albums.stream().map(album -> bearing.get(album.title()) > 3 && bearing.get(album.title()) * 2 > albums.size()
                ? new ComicAlbum(album.number(), "", album.codes(), album.year(), album.publisher(), album.coverUrl()) : album).toList();
    }

    private static boolean isFrench(BnfRecord record) {
        return record.language().isEmpty() || record.language().equals("fre");
    }

    private boolean names(BnfRecord printing) {
        return key(printing.series()).equals(key(title));
    }

    private boolean longerName(BnfRecord printing) {
        return key(printing.series()).endsWith(" " + key(title));
    }

    /** The albums of each record of the series, the longest list of albums really sold first. */
    private List<Map<Integer, ComicAlbum>> numbered(List<BnfRecord> printings, Predicate<BnfRecord> mine) {
        Map<String, Map<Integer, List<BnfRecord>>> bySet = new HashMap<>();
        for (BnfRecord printing : printings) {
            if (printing.number() != null && printing.number() > 0 && mine.test(printing)) {
                bySet.computeIfAbsent(printing.seriesId(), id -> new TreeMap<>())
                        .computeIfAbsent(printing.number(), number -> new ArrayList<>()).add(printing);
            }
        }
        return bySet.entrySet().stream().sorted(Comparator.comparingInt((Map.Entry<String, Map<Integer, List<BnfRecord>>> set) -> -following(sold(set.getValue())).size())
                        .thenComparing(Map.Entry::getKey)).map(Map.Entry::getValue)
                .map(set -> set.entrySet().stream().collect(Collectors.toMap(Map.Entry::getKey, entry -> sold(entry.getKey(), entry.getValue()))))
                .toList();
    }

    private static Set<Integer> sold(Map<Integer, List<BnfRecord>> set) {
        return set.entrySet().stream().filter(album -> album.getValue().stream().anyMatch(ComicSeries::isAlbum)).map(Map.Entry::getKey)
                .collect(Collectors.toSet());
    }

    /** The numbers from the first one on, until a hole too wide: a paperback library gives its own ("1171"). */
    private static List<Integer> following(Set<Integer> numbers) {
        List<Integer> following = new ArrayList<>();
        for (int number : new TreeSet<>(numbers)) {
            if (number - (following.isEmpty() ? 0 : following.get(following.size() - 1)) > WIDEST_GAP) {
                break;
            }
            following.add(number);
        }
        return following;
    }

    /** The album as sold; out of special editions alone, only its title is kept. */
    private ComicAlbum sold(int number, List<BnfRecord> printings) {
        return printings.stream().anyMatch(ComicSeries::isAlbum) ? album(number, printings.stream().filter(ComicSeries::ofOneAlbum).toList())
                : new ComicAlbum(number, album(number, printings).title(), List.of(), "", "", null);
    }

    private static boolean isSpecial(ComicAlbum album) {
        return album.publisher().isEmpty() && album.codes().isEmpty() && album.year().isEmpty();
    }

    /**
     * The lists that give the same titles to the same numbers as the ones before them.
     *
     * @param others lists under a longer name: a title left out agrees with nothing there
     * @param named  every list of this very name, to fill the holes: Dupuis sold "Game Over" 1 to 4 and from 12, Mad
     *               Fabrik 5 to 11
     */
    private static List<Map<Integer, ComicAlbum>> agreeing(List<Map<Integer, ComicAlbum>> sets, List<Map<Integer, ComicAlbum>> others,
                                                           List<Map<Integer, ComicAlbum>> named) {
        List<Map<Integer, ComicAlbum>> agreeing = new ArrayList<>();
        Map<Integer, ComicAlbum> known = new HashMap<>();
        for (Map<Integer, ComicAlbum> set : sets) {
            List<Integer> shared = set.keySet().stream().filter(known::containsKey).toList();
            long agreed = shared.stream().filter(number -> sameTitle(set.get(number), known.get(number))).count();
            if (known.isEmpty() || agreed > 0 && agreed * 2 >= shared.size()) {
                agreeing.add(set);
                set.forEach(known::putIfAbsent);
            }
        }
        for (Map<Integer, ComicAlbum> set : others) {
            List<Integer> shared = set.keySet().stream().filter(number -> known.containsKey(number)
                    && !key(known.get(number).title()).isEmpty() && !key(set.get(number).title()).isEmpty()).toList();
            long agreed = shared.stream().filter(number -> sameTitle(set.get(number), known.get(number))).count();
            if (agreed > 0 && agreed * 2 > shared.size()) {
                agreeing.add(set);
                set.forEach(known::putIfAbsent);
            }
        }
        int last = following(known.keySet()).stream().mapToInt(Integer::intValue).max().orElse(0);
        for (Map<Integer, ComicAlbum> set : named) {
            // One album alone in a hole may be anything; several that fit, in their time too, are the missing ones.
            if (set.size() > 1 && set.values().stream().allMatch(album -> album.number() < last && inTime(album, known))) {
                agreeing.add(set);
                set.forEach(known::putIfAbsent);
            }
        }
        return agreeing;
    }

    /** It came out after the albums before it and before the ones after it: the complete works, thirty years later, do not. */
    private static boolean inTime(ComicAlbum album, Map<Integer, ComicAlbum> known) {
        return !known.containsKey(album.number()) && !album.year().isEmpty() && known.values().stream().filter(other -> !other.year().isEmpty())
                .allMatch(other -> other.number() < album.number() ? other.year().compareTo(album.year()) <= 0 : other.year().compareTo(album.year()) >= 0);
    }

    /** One list out of several. A title two lists number apart keeps the number most of them give. */
    private static Map<Integer, ComicAlbum> merged(List<Map<Integer, ComicAlbum>> sets, boolean special) {
        Map<String, Map<Integer, Long>> votes = sets.stream().flatMap(set -> set.values().stream()).filter(album -> !album.title().isEmpty())
                .collect(Collectors.groupingBy(album -> key(album.title()), Collectors.groupingBy(ComicAlbum::number, Collectors.counting())));
        // "The Time Trap", 1 and 2: one title for several albums of a same list is no mistake.
        Set<String> several = sets.stream().flatMap(set -> set.values().stream().collect(Collectors.groupingBy(album -> key(album.title()),
                Collectors.counting())).entrySet().stream()).filter(title -> title.getValue() > 1).map(Map.Entry::getKey).collect(Collectors.toSet());
        Map<Integer, ComicAlbum> merged = new TreeMap<>();
        for (Map<Integer, ComicAlbum> set : sets) {
            Set<String> titles = merged.values().stream().map(album -> key(album.title())).collect(Collectors.toSet());
            set.forEach((number, album) -> {
                String title = key(album.title());
                boolean mistaken = !title.isEmpty() && !several.contains(title)
                        && votes.get(title).values().stream().anyMatch(count -> count > votes.get(title).get(number));
                if (!mistaken && isSpecial(album) == special && (title.isEmpty() || !titles.contains(title))) {
                    merged.putIfAbsent(number, album);
                }
            });
        }
        return merged;
    }

    /** The first year, a cover and the older barcodes, from every printing that bears this title and no other number. */
    private ComicAlbum withOtherPrintings(ComicAlbum album, Collection<ComicAlbum> albums, List<BnfRecord> printings) {
        String wanted = key(album.title());
        if (wanted.isEmpty() || albums.stream().filter(other -> key(other.title()).equals(wanted)).count() > 1) {
            return album;
        }
        // "Kriss de Valnor" is an album of Thorgal, "Kriss de Valnor, tome 1" the first one of another series.
        List<BnfRecord> same = printings.stream().filter(printing -> key(ownTitle(printing)).equals(wanted)
                && (printing.part().isEmpty() || key(printing.title()).equals(key(title)))).toList();
        return new ComicAlbum(album.number(), album.title(),
                Stream.concat(album.codes().stream(), same.stream().map(BnfRecord::code).filter(ComicSeries::isBook)).distinct().toList(),
                Stream.concat(Stream.of(album.year()), same.stream().map(BnfRecord::year)).filter(year -> !year.isEmpty())
                        .min(Comparator.naturalOrder()).orElse(""), album.publisher(),
                Stream.concat(Stream.ofNullable(album.coverUrl()), same.stream().map(BnfRecord::coverUrl).filter(Objects::nonNull))
                        .findFirst().orElse(null));
    }

    /** The cartoon on DVD bears the title of the album too. */
    private static boolean isBook(String code) {
        return code.startsWith("97");
    }

    static boolean sameTitle(ComicAlbum one, ComicAlbum other) {
        return one.title().isEmpty() || other.title().isEmpty() || key(one.title()).equals(key(other.title()));
    }

    /** One album out of its printings: the title most of them bear, the barcode of the last one, the year of the first one. */
    private ComicAlbum album(int number, Collection<BnfRecord> printings) {
        Map<String, List<BnfRecord>> byTitle = new LinkedHashMap<>();
        printings.stream().sorted(Comparator.comparing(BnfRecord::year).reversed())
                .forEach(printing -> byTitle.computeIfAbsent(key(ownTitle(printing)), title -> new ArrayList<>()).add(printing));
        List<BnfRecord> same = byTitle.values().stream().max(Comparator.comparingInt((List<BnfRecord> list) -> list.size())
                .thenComparing(list -> !ownTitle(list.get(0)).isEmpty())).orElseThrow();
        return new ComicAlbum(number, ownTitle(same.get(0)),
                same.stream().map(BnfRecord::code).filter(ComicSeries::isBook).distinct().toList(),
                same.stream().map(BnfRecord::year).filter(year -> !year.isEmpty()).min(Comparator.naturalOrder()).orElse(""),
                capital(same.get(0).publisher()), same.stream().map(BnfRecord::coverUrl).filter(Objects::nonNull).findFirst().orElse(null));
    }

    private String ownTitle(BnfRecord printing) {
        // "[4] Bienvenue sur Alflolol", "Le loup en [slip]": the brackets are the cataloguer's, not the cover's.
        return writtenTitle(printing).replaceFirst("^\\[" + printing.number() + "] ?", "").replaceAll("[\\[\\]]", "").trim();
    }

    private String writtenTitle(BnfRecord printing) {
        if (!key(printing.title()).equals(key(title))) {
            return printing.title();
        }
        // "36 Aniel": the number, then the title.
        String part = printing.number() == null ? printing.part()
                : printing.part().replaceFirst("^(?i)(?:tome |vol\\.? |n° ?)?0*" + printing.number() + "(?!\\d)[ .,:]*", "");
        return part.isEmpty() ? printing.subtitle() : part;
    }
}
