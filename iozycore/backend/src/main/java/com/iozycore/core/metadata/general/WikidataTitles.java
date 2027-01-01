package com.iozycore.core.metadata.general;

import com.iozycore.core.domain.catalog.EntityType;
import com.iozycore.core.domain.catalog.SourceIds;
import com.iozycore.core.domain.shared.TexteRecherche;
import com.iozycore.core.metadata.CategorySources;
import com.iozycore.core.metadata.MetadataCandidate;
import com.iozycore.core.metadata.MetadataProvider;
import com.iozycore.core.metadata.SourceUnavailableException;
import com.iozycore.core.metadata.TtlCache;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.time.Duration;
import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeSet;
import java.util.stream.Collectors;

/**
 * The French title of a work, read on Wikidata (CC0, no key) from the id it has at another source. IGDB
 * and BoardGameGeek find a work but only know its English name. A universe takes part by saying where
 * Wikidata keeps its ids (see {@link CategorySources#wikidataPaths}).
 */
@Component
@Order(200)
@RequiredArgsConstructor
@Slf4j
public class WikidataTitles implements MetadataProvider {

    public static final String CODE = "WIKIDATA";
    public static final String LABEL = "Wikidata";
    /** The name a work has in the French shops. */
    public static final String FRENCH_TITLE = "titleFrench";

    private static final String URL = "https://query.wikidata.org/sparql?format=json&query=%s";
    /** "mul" is the name that holds in every language: a game nobody translated has only this one. */
    private static final String QUERY = """
            SELECT ?id ?fr ?mul WHERE { VALUES ?id { %s } ?work %s ?id .
            OPTIONAL { ?work rdfs:label ?fr FILTER(lang(?fr) = "fr") }
            OPTIONAL { ?work rdfs:label ?mul FILTER(lang(?mul) = "mul") } }""";

    private final List<CategorySources> universes;
    private final ObjectMapper objectMapper = new ObjectMapper();
    /** By "igdbId 7346"; an id without a French title is kept too, as "". */
    private final TtlCache<String, String> cache = new TtlCache<>(Duration.ofHours(24), 5000);

    @Override
    public boolean supports(EntityType entityType) {
        return CategorySources.feeds(universes, CODE, entityType);
    }

    @Override
    public boolean findsWorks() {
        return false;
    }

    /** Wikidata finds no work here: it only names the ones the other sources found. */
    @Override
    public List<MetadataCandidate> search(String query) {
        return List.of();
    }

    /** Adds the French titles, in one call for the whole list. A silent Wikidata leaves the list as it is. */
    @Override
    public List<MetadataCandidate> complete(EntityType entityType, String query, List<MetadataCandidate> candidates) {
        Map<String, TreeSet<String>> ids = new HashMap<>();
        candidates.stream().filter(candidate -> !candidate.attributes().containsKey(FRENCH_TITLE))
                .forEach(candidate -> SourceIds.of(candidate.attributes()).forEach((key, id) -> ids.computeIfAbsent(key, k -> new TreeSet<>()).add(id)));
        Map<String, String> titles = new HashMap<>();
        try {
            ids.forEach((key, values) -> titles.putAll(titles(key, values)));
        } catch (SourceUnavailableException e) {
            log.warn("No French title: {}", e.getMessage());
        }
        return candidates.stream().map(candidate -> named(candidate, titles)).toList();
    }

    private static MetadataCandidate named(MetadataCandidate candidate, Map<String, String> titles) {
        String title = SourceIds.of(candidate.attributes()).entrySet().stream()
                .map(id -> titles.getOrDefault(id.getKey() + " " + id.getValue(), ""))
                .filter(name -> !name.isEmpty()).findFirst().orElse(null);
        if (title == null || candidate.attributes().containsKey(FRENCH_TITLE)) {
            return candidate;
        }
        Map<String, Object> attributes = new HashMap<>(candidate.attributes());
        // "Sekiro : Shadows Die Twice" is the same name: the one of the source keeps its writing.
        attributes.put(FRENCH_TITLE, TexteRecherche.normaliser(title).equals(TexteRecherche.normaliser(candidate.title()))
                ? candidate.title() : title);
        return new MetadataCandidate(candidate.source(), candidate.externalId(), candidate.title(),
                candidate.imageUrl(), attributes, candidate.volume());
    }

    @Override
    public Map<String, Object> details(Map<String, Object> attributes) {
        return SourceIds.of(attributes).entrySet().stream()
                .flatMap(id -> titles(id.getKey(), List.of(id.getValue())).values().stream())
                .filter(title -> !title.isEmpty()).findFirst()
                .map(title -> Map.<String, Object>of(FRENCH_TITLE, title)).orElse(Map.of());
    }

    /** The titles by "key id", "" for a work Wikidata does not name in French. */
    private Map<String, String> titles(String key, Collection<String> ids) {
        String path = universes.stream().map(universe -> universe.wikidataPaths().get(key))
                .filter(java.util.Objects::nonNull).findFirst().orElse(null);
        if (path == null) {
            return Map.of();
        }
        Map<String, String> titles = new HashMap<>();
        TreeSet<String> asked = new TreeSet<>();
        for (String id : ids) {
            // An id goes inside a query: letters and digits only.
            if (id.matches("[\\w-]+")) {
                cache.get(key + " " + id).ifPresentOrElse(title -> titles.put(key + " " + id, title), () -> asked.add(id));
            }
        }
        if (!asked.isEmpty()) {
            Map<String, String> read = parse(ask(QUERY.formatted(
                    asked.stream().map(id -> '"' + id + '"').collect(Collectors.joining(" ")), path)));
            for (String id : asked) {
                String title = read.getOrDefault(id, "");
                titles.put(key + " " + id, title);
                cache.put(key + " " + id, title);
            }
        }
        return titles;
    }

    /** One call to Wikidata; the tests answer in its place. */
    String ask(String query) {
        return SourceHttp.get(URL, query);
    }

    private Map<String, String> parse(String body) {
        Map<String, String> titles = new HashMap<>();
        for (JsonNode row : objectMapper.readTree(body).path("results").path("bindings")) {
            String title = row.path("fr").path("value").asString(row.path("mul").path("value").asString(""));
            titles.putIfAbsent(row.path("id").path("value").asString(""), title);
        }
        return titles;
    }
}
