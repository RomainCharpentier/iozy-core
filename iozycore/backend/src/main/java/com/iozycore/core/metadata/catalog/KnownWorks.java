package com.iozycore.core.metadata.catalog;

import com.iozycore.core.domain.catalog.EntityType;
import com.iozycore.core.domain.catalog.SourceIds;
import com.iozycore.core.domain.shared.TexteRecherche;
import com.iozycore.core.metadata.CategorySources;
import com.iozycore.core.metadata.MetadataCandidate;
import com.iozycore.core.metadata.MetadataProvider;
import com.iozycore.core.metadata.general.WikidataTitles;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * The common works shipped with the app (catalogue/known-works.json, built by scripts/socle/build_works.py).
 * An installation without any key finds them, and their French title was read by a person: it wins over the
 * one of every source. Nothing here is asked on the network.
 */
@Component
@Order(100)
public class KnownWorks implements MetadataProvider {

    public static final String SOURCE = "IOZYCORE";
    private static final int MAX_RESULTS = 10;

    private record Work(String title, String original, List<String> names, Map<String, Object> attributes) {
    }

    private final Map<String, List<Work>> byType = new HashMap<>();
    /** By "bggId 9209". */
    private final Map<String, Work> bySourceId = new HashMap<>();

    public KnownWorks(List<CategorySources> universes) {
        Map<String, CategorySources.KnownWorkKeys> keysByType = new HashMap<>();
        universes.forEach(universe -> universe.knownWorkKeys().ifPresent(keys -> keysByType.put(keys.typeCode(), keys)));
        try (InputStream file = KnownWorks.class.getResourceAsStream("/catalogue/known-works.json")) {
            new ObjectMapper().readTree(file).properties().forEach(type -> {
                CategorySources.KnownWorkKeys keys = keysByType.get(type.getKey());
                if (keys != null) {
                    type.getValue().forEach(work -> add(keys, work));
                }
            });
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    private void add(CategorySources.KnownWorkKeys keys, JsonNode line) {
        String id = line.path("id").asString();
        Map<String, Object> attributes = new HashMap<>();
        attributes.put(keys.id(), id);
        attributes.put(WikidataTitles.FRENCH_TITLE, line.path("title").asString());
        String date = line.path("date").asString("");
        if (!date.isEmpty()) {
            attributes.put(keys.date(), keys.wholeDate() ? date : date.substring(0, 4));
        }
        if (line.has("by")) {
            attributes.put(keys.author(), line.path("by").path(0).asString());
        }
        // Every name it is searched by: the one sold in France, the original one, the others written on the books.
        List<String> names = new ArrayList<>(List.of(line.path("title").asString(), line.path("original").asString("")));
        line.path("also").forEach(name -> names.add(name.asString()));
        Work work = new Work(names.get(0), names.get(1), names.stream().map(TexteRecherche::pourRecherche).toList(), attributes);
        byType.computeIfAbsent(keys.typeCode(), k -> new ArrayList<>()).add(work);
        bySourceId.put(keys.id() + " " + id, work);
    }

    @Override
    public boolean supports(EntityType entityType) {
        return byType.containsKey(entityType.code());
    }

    /** What is shipped only helps the sources: switching them all off still means no search. */
    @Override
    public boolean findsWorks() {
        return false;
    }

    @Override
    public List<MetadataCandidate> search(String query) {
        return List.of();
    }

    /**
     * Names the works found as they are sold in France, then adds the ones of this name that no source gave.
     * The works that bear exactly the name asked for come first: "Louve" was the seventh, after "Petite Louve".
     */
    @Override
    public List<MetadataCandidate> complete(EntityType type, String query, List<MetadataCandidate> found) {
        List<MetadataCandidate> works = new ArrayList<>();
        for (MetadataCandidate candidate : found) {
            works.add(ofId(candidate.attributes()).map(known -> named(candidate, known)).orElse(candidate));
        }
        String words = TexteRecherche.pourRecherche(query);
        if (!words.isEmpty()) {
            byType.getOrDefault(type.code(), List.of()).stream()
                    .filter(work -> speaksOf(work, words))
                    .filter(work -> found.stream().noneMatch(other -> SourceIds.same(other.attributes(), work.attributes())
                            || (sameTitle(other.title(), work) && !SourceIds.different(other.attributes(), work.attributes()))))
                    .limit(MAX_RESULTS)
                    .forEach(work -> works.add(new MetadataCandidate(SOURCE,
                            SourceIds.of(work.attributes()).values().iterator().next(),
                            work.original().isEmpty() ? work.title() : work.original(), null, work.attributes())));
            works.sort(Comparator.comparing(work -> !bears(work, words)));
        }
        return works;
    }

    @Override
    public Map<String, Object> details(Map<String, Object> attributes) {
        return ofId(attributes).map(Work::attributes).orElse(Map.of());
    }

    private Optional<Work> ofId(Map<String, Object> attributes) {
        return SourceIds.of(attributes).entrySet().stream().map(id -> bySourceId.get(id.getKey() + " " + id.getValue()))
                .filter(java.util.Objects::nonNull).findFirst();
    }

    private static MetadataCandidate named(MetadataCandidate candidate, Work known) {
        Map<String, Object> attributes = new HashMap<>(known.attributes());
        attributes.putAll(candidate.attributes());
        attributes.put(WikidataTitles.FRENCH_TITLE, known.title());
        return new MetadataCandidate(candidate.source(), candidate.externalId(), candidate.title(), candidate.imageUrl(),
                attributes, candidate.volume());
    }

    private boolean bears(MetadataCandidate candidate, String words) {
        return TexteRecherche.pourRecherche(candidate.title()).equals(words)
                || ofId(candidate.attributes()).filter(work -> work.names().contains(words)).isPresent();
    }

    private static boolean speaksOf(Work work, String words) {
        return work.names().stream().anyMatch(name -> TexteRecherche.contientChaqueMot(name, words));
    }

    private static boolean sameTitle(String title, Work work) {
        return work.names().contains(TexteRecherche.pourRecherche(title));
    }
}
