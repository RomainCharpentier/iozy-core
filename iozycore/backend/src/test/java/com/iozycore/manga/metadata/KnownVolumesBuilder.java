package com.iozycore.manga.metadata;

import com.iozycore.core.domain.shared.Barcodes;
import com.iozycore.core.domain.shared.TexteRecherche;
import com.iozycore.core.metadata.SourceUnavailableException;
import com.iozycore.manga.metadata.bnf.BnfVolumeSearchProvider;
import com.iozycore.manga.metadata.bnf.SudocVolumes;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfSystemProperty;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.node.ObjectNode;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import java.util.TreeSet;
import java.util.stream.Collectors;
import java.util.stream.IntStream;

/**
 * Builds the French volumes shipped with the app, src/main/resources/catalogue/known-volumes.json, from the
 * BnF (open licence) and with the very rules of the app. The Sudoc (open licence too) only gives the codes that the
 * BnF lacks. Not a test: it runs only when asked. What each said is kept next to the result, so it goes on where it
 * stopped and a change of the rules asks nothing again.
 *
 * <pre>mvn test -Dtest=KnownVolumesBuilder -Dknown.volumes=/path/known-volumes.json</pre>
 */
@EnabledIfSystemProperty(named = "known.volumes", matches = ".+")
class KnownVolumesBuilder {

    private final ObjectMapper json = new ObjectMapper();
    private final BnfVolumeSearchProvider bnf = new BnfVolumeSearchProvider();
    private final SudocVolumes sudoc = new SudocVolumes();

    @Test
    void build() throws Exception {
        Path out = Path.of(System.getProperty("known.volumes"));
        Path answers = Path.of(out + ".answers");
        ObjectNode said = Files.exists(answers) ? (ObjectNode) json.readTree(Files.readString(answers)) : json.createObjectNode();
        Path secondAnswers = Path.of(out + ".sudoc");
        ObjectNode saidBySudoc = Files.exists(secondAnswers) ? (ObjectNode) json.readTree(Files.readString(secondAnswers))
                : json.createObjectNode();
        JsonNode works = json.readTree(getClass().getResourceAsStream("/catalogue/known-works.json")).path("MANGA");
        // malId -> edition -> volume number -> ISBN, "" when the BnF gives none.
        Map<String, Map<String, Map<Integer, String>>> series = new TreeMap<>();
        for (JsonNode work : works) {
            String id = work.path("id").asString();
            if (!said.has(id)) {
                if (Boolean.getBoolean("known.volumes.offline")) {
                    continue;
                }
                said.set(id, json.valueToTree(ask(work, works)));
                Files.writeString(answers, json.writeValueAsString(said));
            }
            List<VolumeCandidate> found = read(said.path(id));
            Map<String, Map<Integer, String>> editions = new TreeMap<>();
            for (VolumeCandidate volume : TomeSearchService.finaliser(found)) {
                if (!TomeSearchService.EDITION_INCONNUE.equals(volume.edition())) {
                    editions.computeIfAbsent(volume.edition(), k -> new TreeMap<>()).put(volume.volumeNumber(),
                            volume.isbn() == null ? "" : Barcodes.normalize(volume.isbn()).orElse(""));
                }
            }
            // Volumes 19 and 21 exist, so does 20: the BnF lacks its record, not the shop.
            List<VolumeCandidate> run = mainRun(TomeSearchService.finaliser(found));
            holes(run).forEach(number -> editions.get(run.get(0).edition()).put(number, ""));
            Map<String, List<Volume>> claims = withoutRepeatedCodes(editions);
            if (editions.values().stream().anyMatch(edition -> edition.containsValue(""))) {
                if (!saidBySudoc.has(id) && !Boolean.getBoolean("known.volumes.offline")) {
                    saidBySudoc.set(id, json.valueToTree(askSudoc(work, works)));
                    Files.writeString(secondAnswers, json.writeValueAsString(saidBySudoc));
                }
                complete(editions, found);
                unmix(editions, found, read(saidBySudoc.path(id)));
                complete(editions, read(saidBySudoc.path(id)));
            }
            giveBack(claims, editions);
            // One volume without a code recognizes nothing, and its number is in another edition.
            editions.values().removeIf(edition -> editions.size() > 1 && edition.size() == 1 && edition.containsValue(""));
            System.out.println("KNOWN " + work.path("title").asString() + " " + editions.entrySet().stream()
                    .map(e -> e.getKey() + "=" + e.getValue().size() + "/" + ((TreeMap<Integer, String>) e.getValue()).lastKey()).toList());
            if (!editions.isEmpty()) {
                series.put(id, editions);
            }
        }
        leaveToTheSequel(series, works);
        Files.writeString(out, series.entrySet().stream().map(e -> json.writeValueAsString(e.getKey()) + ": "
                + json.writeValueAsString(e.getValue())).collect(Collectors.joining(",\n", "{\n", "\n}\n")));
    }

    private record Volume(String edition, int number) {
    }

    private List<VolumeCandidate> read(JsonNode volumes) {
        List<VolumeCandidate> found = new ArrayList<>();
        volumes.forEach(volume -> found.add(json.treeToValue(volume, VolumeCandidate.class)));
        return found;
    }

    /** A barcode said for two volumes names neither of them, until something tells which: taken away, and returned. */
    static Map<String, List<Volume>> withoutRepeatedCodes(Map<String, Map<Integer, String>> editions) {
        Map<String, List<Volume>> claims = new TreeMap<>();
        editions.forEach((edition, volumes) -> volumes.forEach((number, code) -> {
            if (!code.isEmpty()) {
                claims.computeIfAbsent(code, k -> new ArrayList<>()).add(new Volume(edition, number));
            }
        }));
        claims.values().removeIf(volumes -> volumes.size() < 2);
        editions.values().forEach(edition -> edition.replaceAll((number, code) -> claims.containsKey(code) ? "" : code));
        return claims;
    }

    /**
     * Believed only for a volume without a code, of the same edition (the plain run, or an edition of the same name)
     * and of a publisher block the edition already has, and never a code said for two volumes there too. Between two
     * printings, the one next to its neighbours.
     */
    static void complete(Map<String, Map<Integer, String>> editions, List<VolumeCandidate> others) {
        Set<String> used = editions.values().stream().flatMap(edition -> edition.values().stream()).collect(Collectors.toSet());
        editions.forEach((name, volumes) -> missing(volumes).forEach(number -> codesOf(others, name, volumes, number).stream()
                .filter(code -> !used.contains(code)).findFirst().ifPresent(code -> {
                    volumes.put(number, code);
                    used.add(code);
                })));
    }

    /**
     * The BnF files volume 25 of "Hunter x Hunter" as a second 24: the code goes to the volume that misses one and that
     * the other source names, when the volume that had it has another of its own.
     */
    static void unmix(Map<String, Map<Integer, String>> editions, List<VolumeCandidate> bnf, List<VolumeCandidate> others) {
        editions.forEach((name, volumes) -> missing(volumes).forEach(number -> codesOf(others, name, volumes, number).forEach(code ->
                volumes.entrySet().stream().filter(volume -> volume.getValue().equals(code)).findFirst()
                        .ifPresent(wrong -> codesOf(bnf, name, volumes, wrong.getKey()).stream()
                                .filter(own -> !volumes.containsValue(own)).findFirst().ifPresent(own -> {
                                    wrong.setValue(own);
                                    volumes.put(number, code);
                                })))));
    }

    private static List<Integer> missing(Map<Integer, String> volumes) {
        return volumes.keySet().stream().filter(number -> volumes.get(number).isEmpty()).toList();
    }

    private static List<String> codesOf(List<VolumeCandidate> books, String edition, Map<Integer, String> volumes, int number) {
        Set<String> blocks = volumes.values().stream().filter(code -> !code.isEmpty()).map(KnownVolumesBuilder::block)
                .collect(Collectors.toSet());
        Map<String, Set<Integer>> numbers = books.stream().filter(book -> book.isbn() != null)
                .collect(Collectors.groupingBy(book -> Barcodes.normalize(book.isbn()).orElse(""),
                        Collectors.mapping(VolumeCandidate::volumeNumber, Collectors.toSet())));
        return books.stream().filter(book -> book.volumeNumber() == number && book.isbn() != null)
                .filter(book -> VolumeCandidate.isNamedEdition(edition)
                        ? VolumeCandidate.editionKey(edition).equals(VolumeCandidate.editionKey(book.edition()))
                        : !VolumeCandidate.isNamedEdition(book.edition()))
                .map(book -> Barcodes.normalize(book.isbn()).orElse(""))
                .filter(code -> blocks.contains(block(code)) && numbers.get(code).size() == 1)
                .sorted(Comparator.comparingLong(code -> distance(code, volumes, number))).toList();
    }

    /** How far a code is from the ones of the volumes before and after: a publisher numbers its books in order. */
    private static long distance(String code, Map<Integer, String> volumes, int number) {
        return IntStream.of(number - 1, number + 1).mapToObj(near -> volumes.getOrDefault(near, "")).filter(near -> !near.isEmpty())
                .mapToLong(near -> Math.abs(Long.parseLong(near) - Long.parseLong(code))).min().orElse(Long.MAX_VALUE);
    }

    /**
     * A repeated code that nobody explained goes back to the volume that is alone to miss one; or, when it is one book
     * filed under two names of edition, to the edition that has a name of its own, else to the fullest.
     */
    static void giveBack(Map<String, List<Volume>> claims, Map<String, Map<Integer, String>> editions) {
        claims.forEach((code, volumes) -> {
            List<Volume> left = volumes.stream().filter(volume -> editions.get(volume.edition()).get(volume.number()).isEmpty()).toList();
            if (editions.values().stream().anyMatch(edition -> edition.containsValue(code))
                    || left.stream().map(Volume::number).distinct().count() != 1) {
                return;
            }
            Volume owner = left.stream().max(Comparator.comparing((Volume volume) -> VolumeCandidate.isNamedEdition(volume.edition())
                    && editions.get(volume.edition()).size() > 1).thenComparing(volume -> editions.get(volume.edition()).size())).orElseThrow();
            editions.get(owner.edition()).put(owner.number(), code);
        });
    }

    private List<VolumeCandidate> askSudoc(JsonNode work, JsonNode works) throws InterruptedException {
        String title = work.path("title").asString();
        Set<String> names = new LinkedHashSet<>(List.of(title));
        work.path("also").forEach(name -> names.add(name.asString()));
        List<VolumeCandidate> all = new ArrayList<>();
        for (String name : names) {
            for (int attempt = 0; ; attempt++) {
                try {
                    Thread.sleep(3_000);
                    all.addAll(sudoc.search(name, work.path("by").path(0).asString(""), otherWorks(work, works)));
                    break;
                } catch (SourceUnavailableException e) {
                    System.out.println("KNOWN wait " + e.getMessage());
                    if (attempt == 5) {
                        throw e;
                    }
                    Thread.sleep(20_000);
                }
            }
        }
        return all;
    }

    private static List<String> otherWorks(JsonNode work, JsonNode works) {
        List<String> others = new ArrayList<>();
        for (JsonNode other : works) {
            if (other != work && TexteRecherche.contient(other.path("title").asString(), work.path("title").asString())) {
                others.add(other.path("title").asString());
            }
        }
        return others;
    }

    /** "Dark wing" 2 is filed under "Saint Seiya" and under "Saint Seiya : Dark Wing": the book is the one of the longer title. */
    private static void leaveToTheSequel(Map<String, Map<String, Map<Integer, String>>> series, JsonNode works) {
        Map<String, String> titles = new TreeMap<>();
        works.forEach(work -> titles.put(work.path("id").asString(), work.path("title").asString()));
        Map<String, Set<String>> owners = new TreeMap<>();
        series.forEach((id, editions) -> editions.values().forEach(edition -> edition.values().stream().filter(code -> !code.isEmpty())
                .forEach(code -> owners.computeIfAbsent(code, k -> new TreeSet<>()).add(id))));
        owners.forEach((code, ids) -> {
            String owner = ids.stream().max(Comparator.comparingInt(id -> titles.get(id).length())).orElseThrow();
            ids.stream().filter(id -> !id.equals(owner)).forEach(id -> {
                System.out.println("KNOWN " + code + " leaves " + titles.get(id) + " for " + titles.get(owner));
                series.get(id).values().forEach(edition -> edition.values().remove(code));
                series.get(id).values().removeIf(Map::isEmpty);
            });
        });
    }

    /** Under the French title, else under the original one; and under each other name written on the books. */
    private List<VolumeCandidate> ask(JsonNode work, JsonNode works) throws InterruptedException {
        String title = work.path("title").asString();
        List<String> otherWorks = otherWorks(work, works);
        List<VolumeCandidate> found = byEachAuthor(title, work, otherWorks);
        if (found.isEmpty() && work.has("original")) {
            found = byEachAuthor(work.path("original").asString(), work, otherWorks);
        }
        List<VolumeCandidate> all = new ArrayList<>(found);
        for (JsonNode name : work.path("also")) {
            all.addAll(byEachAuthor(name.asString(), work, otherWorks));
        }
        // Some records have no author: the title alone finds them, and only a book that fills a hole is believed.
        List<VolumeCandidate> run = mainRun(TomeSearchService.finaliser(all));
        if (!holes(run).isEmpty()) {
            Set<String> blocks = run.stream().map(KnownVolumesBuilder::block).collect(Collectors.toSet());
            search(title, "", otherWorks).stream()
                    .filter(volume -> holes(run).contains(volume.volumeNumber()) && volume.isbn() != null && blocks.contains(block(volume)))
                    .filter(volume -> BnfVolumeSearchProvider.addedWords(volume.title().replaceFirst(" T\\d+$", ""), title).isEmpty())
                    .filter(volume -> VolumeCandidate.editionKey(volume.edition()).equals(VolumeCandidate.editionKey(run.get(0).edition())))
                    .forEach(all::add);
        }
        return all;
    }

    /** The plain edition with the most volumes. */
    private static List<VolumeCandidate> mainRun(List<VolumeCandidate> volumes) {
        return volumes.stream().filter(volume -> !VolumeCandidate.isNamedEdition(volume.edition())
                        && !TomeSearchService.EDITION_INCONNUE.equals(volume.edition()))
                .collect(Collectors.groupingBy(VolumeCandidate::edition)).values().stream()
                .max(Comparator.comparingInt(List::size)).orElse(List.of());
    }

    private static Set<Integer> holes(List<VolumeCandidate> run) {
        Set<Integer> holes = IntStream.rangeClosed(1, run.stream().mapToInt(VolumeCandidate::volumeNumber).max().orElse(0))
                .boxed().collect(Collectors.toCollection(TreeSet::new));
        run.forEach(volume -> holes.remove(volume.volumeNumber()));
        return holes;
    }

    /** The publisher of an ISBN: its first digits. */
    private static String block(VolumeCandidate volume) {
        return volume.isbn() == null ? "" : block(Barcodes.normalize(volume.isbn()).orElse(""));
    }

    private static String block(String code) {
        return code.length() < 8 ? "" : code.substring(0, 8);
    }

    private List<VolumeCandidate> byEachAuthor(String name, JsonNode work, List<String> otherWorks) throws InterruptedException {
        // Every author: half of Undead Unluck is filed under "Tozuka", the other half under "Totsuka".
        List<VolumeCandidate> found = new ArrayList<>();
        for (JsonNode author : work.path("by")) {
            found.addAll(search(name, author.asString(), otherWorks));
        }
        return found;
    }

    private List<VolumeCandidate> search(String title, String author, List<String> otherWorks) throws InterruptedException {
        for (int attempt = 0; attempt < 8; attempt++) {
            try {
                Thread.sleep(1500);
                return bnf.searchVolumes(title, author, otherWorks);
            } catch (SourceUnavailableException e) {
                System.out.println("KNOWN wait " + e.getMessage());
                Thread.sleep(20_000);
            }
        }
        throw new IllegalStateException("The BnF does not answer, start again later");
    }
}
