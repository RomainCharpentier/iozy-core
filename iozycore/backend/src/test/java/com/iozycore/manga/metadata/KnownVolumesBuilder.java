package com.iozycore.manga.metadata;

import com.iozycore.core.domain.shared.Barcodes;
import com.iozycore.core.domain.shared.TexteRecherche;
import com.iozycore.core.metadata.SourceUnavailableException;
import com.iozycore.manga.metadata.bnf.BnfVolumeSearchProvider;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfSystemProperty;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.node.ObjectNode;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import java.util.TreeSet;
import java.util.stream.Collectors;
import java.util.stream.IntStream;

/**
 * Builds the French volumes shipped with the app, src/main/resources/catalogue/known-volumes.json, from the
 * BnF alone (open licence) and with the very rules of the app. Not a test: it runs only when asked. What the
 * BnF said is kept next to the result, so it goes on where it stopped and a change of the rules asks nothing again.
 *
 * <pre>mvn test -Dtest=KnownVolumesBuilder -Dknown.volumes=/path/known-volumes.json</pre>
 */
@EnabledIfSystemProperty(named = "known.volumes", matches = ".+")
class KnownVolumesBuilder {

    private final ObjectMapper json = new ObjectMapper();
    private final BnfVolumeSearchProvider bnf = new BnfVolumeSearchProvider();

    @Test
    void build() throws Exception {
        Path out = Path.of(System.getProperty("known.volumes"));
        Path answers = Path.of(out + ".answers");
        ObjectNode said = Files.exists(answers) ? (ObjectNode) json.readTree(Files.readString(answers)) : json.createObjectNode();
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
            List<VolumeCandidate> found = new ArrayList<>();
            said.path(id).forEach(volume -> found.add(json.treeToValue(volume, VolumeCandidate.class)));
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
            // A barcode said for two volumes names neither of them.
            Set<String> codes = new HashSet<>();
            Set<String> repeated = editions.values().stream().flatMap(edition -> edition.values().stream())
                    .filter(code -> !codes.add(code)).collect(Collectors.toSet());
            editions.values().forEach(edition -> edition.replaceAll((number, code) -> repeated.contains(code) ? "" : code));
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
        List<String> otherWorks = new ArrayList<>();
        for (JsonNode other : works) {
            if (other != work && TexteRecherche.contient(other.path("title").asString(), title)) {
                otherWorks.add(other.path("title").asString());
            }
        }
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
        return volume.isbn() == null ? "" : Barcodes.normalize(volume.isbn()).orElse("").replaceAll("^(.{8}).*", "$1");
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
