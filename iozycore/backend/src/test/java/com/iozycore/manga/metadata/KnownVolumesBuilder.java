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
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import java.util.stream.Collectors;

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
        Files.writeString(out, series.entrySet().stream().map(e -> json.writeValueAsString(e.getKey()) + ": "
                + json.writeValueAsString(e.getValue())).collect(Collectors.joining(",\n", "{\n", "\n}\n")));
    }

    /** By each author until one is found, under the French title, then under the original one. */
    private List<VolumeCandidate> ask(JsonNode work, JsonNode works) throws InterruptedException {
        String title = work.path("title").asString();
        List<String> otherWorks = new ArrayList<>();
        for (JsonNode other : works) {
            if (other != work && TexteRecherche.contient(other.path("title").asString(), title)) {
                otherWorks.add(other.path("title").asString());
            }
        }
        for (String name : work.has("original") ? List.of(title, work.path("original").asString()) : List.of(title)) {
            for (JsonNode author : work.path("by")) {
                List<VolumeCandidate> found = search(name, author.asString(), otherWorks);
                if (!found.isEmpty()) {
                    return found;
                }
            }
        }
        return List.of();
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
