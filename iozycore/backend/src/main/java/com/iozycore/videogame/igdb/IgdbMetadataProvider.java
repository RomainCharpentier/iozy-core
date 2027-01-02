package com.iozycore.videogame.igdb;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import com.iozycore.core.domain.catalog.EntityType;
import com.iozycore.core.metadata.MetadataCandidate;
import com.iozycore.core.metadata.MetadataProvider;
import com.iozycore.core.metadata.SourceUnavailableException;
import com.iozycore.core.metadata.TtlCache;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.CompletionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.stream.Stream;

/**
 * Queries the IGDB API (v4, JSON + Apicalypse query language), which
 * belongs to Twitch - authentication uses a Twitch OAuth2 access
 * token (see IgdbTokenProvider), not a static API key like
 * Jikan/BGG. Covers the VIDEO_GAME type only.
 * <p>
 * Accepted limit: averageDurationHours (one of the customFieldKeys of the
 * VIDEO_GAME type) is not available through the basic search fields
 * of IGDB - left out of the attributes, to be entered manually if needed
 * (same limit already accepted on the BGG side for fields not available in
 * search).
 */
@Component
@Order(1)
@RequiredArgsConstructor
@Slf4j
public class IgdbMetadataProvider implements MetadataProvider {

    private static final String GAMES_URL = "https://api.igdb.com/v4/games";
    private static final String MULTI_URL = "https://api.igdb.com/v4/multiquery";
    private static final String COMPANY_AND_PLATFORM_FIELDS =
            "platforms.name,involved_companies.publisher,involved_companies.developer,involved_companies.company.name";
    private static final String SEARCH_BODY =
            "search \"%s\"; fields name,first_release_date,cover.url," + COMPANY_AND_PLATFORM_FIELDS + "; limit 10;";
    /**
     * The games of this name or translated name, the best known first, without their add-ons and special editions.
     * The search of IGDB alone answers nothing to "Harry Potter et la Coupe de feu", and ten other games to "Diablo".
     */
    private static final String NAMED_BODY = """
            query games "named" { fields name,first_release_date,cover.url,%2$s;
              where name ~ "%1$s"* & game_type = (0,4,8,9,10) & version_parent = null; sort total_rating_count desc; limit 10; };
            query alternative_names "translated" { fields %3$s;
              where name ~ "%1$s"* & game.game_type = (0,4,8,9,10) & game.version_parent = null; limit 20; };
            """;
    private static final String DETAILS_BODY =
            "where id = %s; fields first_release_date,cover.url," + COMPANY_AND_PLATFORM_FIELDS + "; limit 1;";

    private static final String COVERS_BODY = "where id = (%s); fields name,cover.url; limit 50;";

    /** By id; empty for a game IGDB has no cover of. */
    private final TtlCache<String, String> covers = new TtlCache<>(Duration.ofHours(24), 500);

    @Value("${igdb.client-id:}")
    private String clientId;

    private final IgdbTokenProvider tokenProvider;
    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(5))
            .build();
    private final ObjectMapper objectMapper = new ObjectMapper();
    private final ExecutorService sideBySide = Executors.newVirtualThreadPerTaskExecutor();

    @Override
    public boolean supports(EntityType entityType) {
        return VideoGameSources.IGDB.feeds(entityType);
    }

    /** Two questions side by side. One answer is enough; without any, IGDB is silent. */
    @Override
    public List<MetadataCandidate> search(String query) {
        // Inside quotes for IGDB, and without the French space before a colon.
        String words = query.replaceAll("[\"\\\\*]", " ").replaceAll("\\s+:", ":").replaceAll("\\s+", " ").trim();
        if (words.isEmpty()) {
            return List.of();
        }
        String fields = COMPANY_AND_PLATFORM_FIELDS;
        String named = NAMED_BODY.formatted(words, fields, ("name,first_release_date,cover.url," + fields).replaceAll("(^|,)", "$1game."));
        List<CompletableFuture<List<MetadataCandidate>>> answers = Stream.of(
                        CompletableFuture.supplyAsync(() -> games(MULTI_URL, named), sideBySide),
                        CompletableFuture.supplyAsync(() -> games(GAMES_URL, SEARCH_BODY.formatted(words)), sideBySide)).toList();
        Map<String, MetadataCandidate> byId = new LinkedHashMap<>();
        SourceUnavailableException silence = null;
        for (CompletableFuture<List<MetadataCandidate>> answer : answers) {
            try {
                answer.join().forEach(game -> byId.putIfAbsent(game.externalId(), game));
            } catch (CompletionException e) {
                log.warn("IGDB for '{}': {}", query, e.getMessage());
                silence = new SourceUnavailableException(e.getMessage(), e);
            }
        }
        if (byId.isEmpty() && silence != null) {
            throw silence;
        }
        return List.copyOf(byId.values());
    }

    /** One call to IGDB; the tests answer in its place. */
    String post(String url, String body) throws Exception {
        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(url))
                .timeout(Duration.ofSeconds(8))
                .header("Client-ID", clientId)
                .header("Authorization", "Bearer " + tokenProvider.getAccessToken())
                .POST(HttpRequest.BodyPublishers.ofString(body))
                .build();
        HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
        // Four calls a second, and a search is two: the next second has room.
        for (int again = 0; response.statusCode() == 429 && again < 2; again++) {
            Thread.sleep(500);
            response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
        }
        if (response.statusCode() != 200) {
            throw new SourceUnavailableException("IGDB answered " + response.statusCode());
        }
        return response.body();
    }

    private List<MetadataCandidate> games(String url, String body) {
        try {
            return parse(post(url, body));
        } catch (SourceUnavailableException e) {
            throw e;
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new SourceUnavailableException("IGDB call interrupted");
        } catch (Exception e) {
            throw new SourceUnavailableException("IGDB call failed: " + e.getMessage(), e);
        }
    }

    /**
     * Every console and the real publisher of a game already in the catalog.
     * The works added before batch 203 only kept the first of each.
     */
    @Override
    public Map<String, Object> details(Map<String, Object> attributes) {
        Object igdbId = attributes.get("igdbId");
        if (igdbId == null || !igdbId.toString().trim().matches("\\d+")) {
            return Map.of();
        }
        try {
            return parseDetails(post(GAMES_URL, DETAILS_BODY.formatted(igdbId.toString().trim())));
        } catch (SourceUnavailableException e) {
            throw e;
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new SourceUnavailableException("IGDB call interrupted");
        } catch (Exception e) {
            throw new SourceUnavailableException("IGDB call failed: " + e.getMessage());
        }
    }

    @Override
    public Map<String, String> covers(List<Map<String, Object>> works) {
        List<String> missing = works.stream().map(work -> String.valueOf(work.get("igdbId")))
                .filter(id -> id.matches("\\d+") && covers.get(id).isEmpty()).distinct().limit(50).toList();
        if (!missing.isEmpty()) {
            List<MetadataCandidate> games = games(GAMES_URL, COVERS_BODY.formatted(String.join(",", missing)));
            missing.forEach(id -> covers.put(id, games.stream().filter(game -> id.equals(game.externalId()) && game.imageUrl() != null)
                    .findFirst().map(MetadataCandidate::imageUrl).orElse("")));
        }
        Map<String, String> found = new HashMap<>();
        works.stream().map(work -> String.valueOf(work.get("igdbId"))).forEach(id -> covers.get(id).filter(url -> !url.isEmpty())
                .ifPresent(url -> found.put(id, url)));
        return found;
    }

    Map<String, Object> parseDetails(String body) throws Exception {
        JsonNode root = objectMapper.readTree(body);
        if (!root.isArray() || root.isEmpty()) {
            return Map.of();
        }
        Map<String, Object> details = new HashMap<>();
        putReleaseDate(root.get(0), details);
        putPlatformsAndCompanies(root.get(0), details);
        // A game found by its French name alone comes without its cover.
        String cover = normalizeCoverUrl(root.get(0).path("cover").path("url").asString(null));
        if (cover != null) {
            details.put("coverImageUrl", cover);
        }
        details.remove("platform");
        details.remove("studio");
        return details;
    }

    List<MetadataCandidate> parse(String body) throws Exception {
        JsonNode root = objectMapper.readTree(body);
        List<MetadataCandidate> candidates = new ArrayList<>();

        List<JsonNode> games = new ArrayList<>();
        // Several questions at once come back as "result" lists; a translated name holds its game.
        root.forEach(one -> (one.has("result") ? one.path("result") : List.of(one))
                .forEach(game -> games.add(game.path("game").isObject() ? game.path("game") : game)));
        for (JsonNode item : games) {
            String igdbId = item.path("id").asString("");
            String title = item.path("name").asString("");
            String imageUrl = normalizeCoverUrl(item.path("cover").path("url").asString(null));

            Map<String, Object> attributes = new HashMap<>();
            attributes.put("igdbId", igdbId);
            putReleaseDate(item, attributes);
            putPlatformsAndCompanies(item, attributes);

            candidates.add(new MetadataCandidate("IGDB", igdbId, title, imageUrl, attributes));
        }
        return candidates;
    }

    /** The first release anywhere: the year tells two games of one title apart. IGDB gives seconds. */
    private static void putReleaseDate(JsonNode item, Map<String, Object> attributes) {
        long seconds = item.path("first_release_date").asLong(Long.MIN_VALUE);
        if (seconds != Long.MIN_VALUE) {
            attributes.put("releaseDate", LocalDate.ofInstant(Instant.ofEpochSecond(seconds), ZoneOffset.UTC).toString());
        }
    }

    /**
     * The first entry of each IGDB list says nothing: Celeste came first on
     * Stadia, and Monolith Soft first on a Zelda. The console depends on the
     * copy, so all of them are kept for the owner to choose; the companies are
     * read by their role. {@code platforms} is joined like the designers of a
     * board game, an attribute is a value the detail page can show and edit.
     */
    private void putPlatformsAndCompanies(JsonNode item, Map<String, Object> attributes) {
        List<String> platforms = new ArrayList<>();
        for (JsonNode platform : item.path("platforms")) {
            String name = platform.path("name").asString("").trim();
            if (!name.isEmpty()) {
                platforms.add(name);
            }
        }
        if (!platforms.isEmpty()) {
            attributes.put("platform", platforms.get(0));
            attributes.put("platforms", String.join(", ", platforms));
        }
        JsonNode companies = item.path("involved_companies");
        String developer = companyWithRole(companies, "developer");
        String anyCompany = companies.isEmpty() ? null : companies.get(0).path("company").path("name").asString(null);
        String studio = developer != null ? developer : anyCompany;
        if (studio != null) {
            attributes.put("studio", studio);
        }
        String publisher = companyWithRole(companies, "publisher");
        if (publisher != null) {
            attributes.put("publisher", publisher);
        }
    }

    private static String companyWithRole(JsonNode companies, String role) {
        for (JsonNode company : companies) {
            if (company.path(role).asBoolean(false)) {
                String name = company.path("company").path("name").asString("").trim();
                if (!name.isEmpty()) {
                    return name;
                }
            }
        }
        return null;
    }

    /** IGDB returns protocol-relative URLs in "thumb" size (//images.igdb.com/.../t_thumb/xxx.jpg) -
     * normalised to https and enlarged to "cover_big" for a better rendering on the client side. */
    private static String normalizeCoverUrl(String rawUrl) {
        if (rawUrl == null || rawUrl.isBlank()) {
            return null;
        }
        String withScheme = rawUrl.startsWith("//") ? "https:" + rawUrl : rawUrl;
        return withScheme.replace("t_thumb", "t_cover_big");
    }
}
