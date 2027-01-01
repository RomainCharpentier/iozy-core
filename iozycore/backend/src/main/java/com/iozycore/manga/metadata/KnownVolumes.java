package com.iozycore.manga.metadata;

import com.iozycore.core.domain.catalog.EntityType;
import com.iozycore.core.domain.shared.Barcodes;
import com.iozycore.core.domain.shared.TexteRecherche;
import com.iozycore.core.metadata.MetadataCandidate;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * The French volumes of the common series, shipped with the app: editions, numbers and ISBNs read at the BnF
 * (catalogue/known-volumes.json, built by KnownVolumesBuilder). They complete the live sources, which stay
 * first. For a scanned book it is the contrary: see {@link KnownVolumeCodes}.
 */
@Component
@Order(100)
public class KnownVolumes implements VolumeSearchProvider {

    private record Volume(Map<String, Object> series, String title, String edition, int number) {
    }

    private final Map<String, List<VolumeCandidate>> byTitle = new HashMap<>();
    private final Map<String, List<VolumeCandidate>> bySeries = new HashMap<>();
    private final Map<String, Volume> byIsbn = new HashMap<>();

    public KnownVolumes() {
        ObjectMapper json = new ObjectMapper();
        JsonNode editions = read(json, "/catalogue/known-volumes.json");
        for (JsonNode work : read(json, "/catalogue/known-works.json").path("MANGA")) {
            String title = work.path("title").asString();
            List<VolumeCandidate> volumes = new ArrayList<>();
            Map<String, Object> series = Map.of("malId", work.path("id").asString());
            editions.path(work.path("id").asString()).properties().forEach(edition ->
                    edition.getValue().properties().forEach(volume -> {
                        int number = Integer.parseInt(volume.getKey());
                        String isbn = volume.getValue().asString();
                        volumes.add(new VolumeCandidate(edition.getKey(), number, null, title,
                                isbn.isEmpty() ? null : isbn, null, null));
                        if (!isbn.isEmpty()) {
                            byIsbn.put(isbn, new Volume(series, title, edition.getKey(), number));
                        }
                    }));
            bySeries.put(work.path("id").asString(), volumes);
            List<String> names = new ArrayList<>(List.of(title, work.path("original").asString(title)));
            work.path("also").forEach(name -> names.add(name.asString()));
            names.forEach(name -> byTitle.putIfAbsent(TexteRecherche.pourRecherche(name), volumes));
        }
    }

    private static JsonNode read(ObjectMapper json, String name) {
        try (InputStream file = KnownVolumes.class.getResourceAsStream(name)) {
            return json.readTree(file);
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    @Override
    public boolean supports(EntityType entityType) {
        return MangaSources.BNF.feeds(entityType);
    }

    /** The whole title only: a spin-off never receives the volumes of its series. */
    @Override
    public List<VolumeCandidate> searchVolumes(String seriesTitle, String author, List<String> excludedTitleFragments) {
        return byTitle.getOrDefault(TexteRecherche.pourRecherche(seriesTitle), List.of());
    }

    /** The volumes of the series that has this MyAnimeList id, whatever its title here. */
    public List<VolumeCandidate> volumesOf(Object malId) {
        return bySeries.getOrDefault(String.valueOf(malId), List.of());
    }

    Optional<MetadataCandidate> lookup(String barcode) {
        return Barcodes.normalize(barcode).map(byIsbn::get).map(volume -> new MetadataCandidate("IOZYCORE", barcode,
                volume.title(), null, volume.series(),
                new MetadataCandidate.Volume(volume.title() + " " + volume.number(), volume.number(), volume.edition())));
    }
}
