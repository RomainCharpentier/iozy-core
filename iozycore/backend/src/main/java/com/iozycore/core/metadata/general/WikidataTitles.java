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
import java.util.ArrayList;
import java.util.Collection;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeSet;
import java.util.stream.Collectors;
import java.util.stream.Stream;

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
    private static final int SHORTEST = 3;
    public static final String LABEL = "Wikidata";
    /** The name a work has in the French shops. */
    public static final String FRENCH_TITLE = "titleFrench";

    private static final String URL = "https://query.wikidata.org/sparql?format=json&query=%s";
    /** "mul" is the name that holds in every language: a game nobody translated has only this one. */
    private static final String QUERY = """
            SELECT ?id ?fr ?mul WHERE { VALUES ?id { %s } ?work %s ?id .
            OPTIONAL { ?work rdfs:label ?fr FILTER(lang(?fr) = "fr") }
            OPTIONAL { ?work rdfs:label ?mul FILTER(lang(?mul) = "mul") } }""";

    /** The works whose French name has these words, as the search page of Wikidata finds them: accents and commas may be missing. */
    private static final String NAMED = """
            SELECT DISTINCT ?work ?id ?fr ?mul ?en WHERE { SERVICE wikibase:mwapi {
            bd:serviceParam wikibase:endpoint "www.wikidata.org" ; wikibase:api "Generator" ; mwapi:generator "search" ;
            mwapi:gsrsearch "%s haswbstatement:%s" ; mwapi:gsrlimit "20" . ?work wikibase:apiOutputItem mwapi:title . }
            ?work %s ?id .
            OPTIONAL { ?work rdfs:label ?fr FILTER(lang(?fr) = "fr") }
            OPTIONAL { ?work rdfs:label ?mul FILTER(lang(?mul) = "mul") }
            OPTIONAL { ?work rdfs:label ?en FILTER(lang(?en) = "en") } }""";

    private final List<CategorySources> universes;
    private final ObjectMapper objectMapper = new ObjectMapper();
    /** By "igdbId 7346"; an id without a French title is kept too, as "". */
    private final TtlCache<String, String> cache = new TtlCache<>(Duration.ofHours(24), 5000);
    /** By "igdbId plantes contre zombies". */
    private final TtlCache<String, List<MetadataCandidate>> namedCache = new TtlCache<>(Duration.ofHours(24), 500);

    @Override
    public boolean supports(EntityType entityType) {
        return CategorySources.feeds(universes, CODE, entityType);
    }

    @Override
    public boolean findsWorks() {
        return false;
    }

    /** Alone, Wikidata makes nothing to search: see {@link #complete}. */
    @Override
    public List<MetadataCandidate> search(String query) {
        return List.of();
    }

    /**
     * Adds the French titles, in one call for the whole list, then the works of the French name that was typed
     * when no source gave one. A silent Wikidata leaves the list as it is.
     */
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
        List<MetadataCandidate> works = new ArrayList<>(candidates.stream().map(candidate -> named(candidate, titles)).toList());
        // "L'Ordre du Phénix": Wikidata knows no word of one letter.
        String words = TexteRecherche.normaliser(query).replaceAll("(^| )\\p{L}(?= |$)", "").trim();
        if (words.length() >= SHORTEST && works.stream().noneMatch(work -> isNamed(work, TexteRecherche.normaliser(query)))) {
            try {
                universes.stream().filter(universe -> CategorySources.feeds(List.of(universe), CODE, entityType))
                        .flatMap(universe -> universe.wikidataPaths().entrySet().stream())
                        .flatMap(path -> worksNamed(words, path.getKey(), path.getValue()).stream())
                        .filter(work -> works.stream().noneMatch(other -> SourceIds.same(other.attributes(), work.attributes())))
                        .toList().forEach(works::add);
            } catch (SourceUnavailableException e) {
                log.warn("No work by its French title: {}", e.getMessage());
            }
        }
        return works;
    }

    private static boolean isNamed(MetadataCandidate work, String words) {
        return words.equals(TexteRecherche.normaliser(work.title()))
                || words.equals(TexteRecherche.normaliser(String.valueOf(work.attributes().get(FRENCH_TITLE))));
    }

    /** @param words already without accents nor punctuation: nothing in it can end the query */
    private List<MetadataCandidate> worksNamed(String words, String key, String path) {
        return namedCache.get(key + " " + words).orElseGet(() -> {
            // A game has one id per console at IGDB: the first one given is the game itself.
            Map<String, JsonNode> rows = new LinkedHashMap<>();
            for (JsonNode row : objectMapper.readTree(ask(NAMED.formatted(words, path.replaceFirst("^.*?(P\\d+).*$", "$1"), path))).path("results").path("bindings")) {
                rows.merge(text(row, "work"), row, (one, other) -> Comparator.comparingInt((JsonNode r) -> text(r, "id").length())
                        .thenComparing(r -> text(r, "id")).compare(one, other) <= 0 ? one : other);
            }
            List<MetadataCandidate> works = rows.values().stream().map(row -> {
                String french = Stream.of("fr", "mul", "en").map(name -> text(row, name)).filter(name -> !name.isEmpty()).findFirst().orElse("");
                String original = Stream.of("en", "mul", "fr").map(name -> text(row, name)).filter(name -> !name.isEmpty()).findFirst().orElse("");
                return new MetadataCandidate(CODE, text(row, "id"), original, null, Map.of(key, text(row, "id"), FRENCH_TITLE, french));
            }).filter(work -> !work.title().isEmpty()).toList();
            namedCache.put(key + " " + words, works);
            return works;
        });
    }

    private static String text(JsonNode row, String name) {
        return row.path(name).path("value").asString("");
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
