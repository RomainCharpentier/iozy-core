package com.iozycore.manga.metadata.anilist;

import com.iozycore.manga.metadata.MangaSources;
import com.iozycore.manga.metadata.SeriesNames;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import com.iozycore.core.domain.catalog.EntityType;
import com.iozycore.core.metadata.MetadataCandidate;
import com.iozycore.core.metadata.MetadataProvider;
import com.iozycore.core.metadata.SourceUnavailableException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.regex.Pattern;

/**
 * The MAIN provider for manga search: AniList
 * (anilist.co), a database of works - not a reading site -
 * with a public GraphQL API, no key, 90 requests per minute per
 * address, no daily quota.
 *
 * <h2>Why first</h2>
 * Born on 2026-09-04 as a backup, when Jikan answered 504 and Google Books
 * 429 at the same time; moved to the front the same day, on a rule given by
 * the user: <b>put forward the source that has the most calls
 * available</b>, so that the works of the application come from the same
 * place and carry the same data (Batch 119). Jikan is limited to 60
 * requests per minute and blocks from time to time, the official MyAnimeList
 * API asks for a key, Google Books has a daily quota; AniList
 * has no key and no daily quota. The three others stay behind (2, 3, 4):
 * the deduplication by title keeps the first candidate met, so
 * its own when it answers, theirs when it is silent.
 *
 * <p>It returns title, year, status, number of volumes, author, cover and
 * the MyAnimeList id ({@code idMal}), under the same attribute keys
 * as Jikan: the French title resolution and the volume search see
 * no difference. It does not know French titles: this
 * part stays with Open Library and Google Books, and the volumes with the BnF.
 */
@Component
@Order(1)
@Slf4j
public class AniListMetadataProvider implements MetadataProvider {

    private static final String ENDPOINT = "https://graphql.anilist.co";
    private static final String QUERY = """
            query ($q: String) {
              Page(perPage: 10) {
                media(search: $q, type: MANGA, isAdult: false, sort: [POPULARITY_DESC]) {
                  id idMal isAdult format status volumes
                  startDate { year }
                  title { romaji english native }
                  coverImage { large }
                  staff(perPage: 6) { edges { role node { name { full } } } }
                }
              }
            }""";
    private static final String AUTHOR_QUERY = """
            query ($q: String) {
              Page(perPage: 1) {
                staff(search: $q) {
                  staffMedia(type: MANGA, sort: [POPULARITY_DESC], perPage: 15) {
                    edges { staffRole node {
                      id idMal isAdult format status volumes
                      startDate { year }
                      title { romaji english native }
                      coverImage { large }
                    } }
                  }
                }
              }
            }""";

    /** Up to 50 works in ONE request: AniList allows 30 requests per minute. */
    private static final String READERS_QUERY = """
            query ($ids: [Int]) {
              Page(perPage: 50) {
                media(idMal_in: $ids, type: MANGA) {
                  idMal
                  recommendations(sort: [RATING_DESC], perPage: 10) {
                    nodes { rating mediaRecommendation {
                      id idMal type isAdult format status volumes
                      startDate { year }
                      title { romaji english native }
                      coverImage { large }
                      staff(perPage: 3) { edges { role node { name { full } } } }
                    } }
                  }
                }
              }
            }""";

    private static final String NAMES_QUERY = """
            query ($id: Int) {
              Page(perPage: 1) {
                media(idMal: $id, type: MANGA) {
                  title { romaji english }
                  synonyms
                  staff(perPage: 12) { edges { role node { name { full alternative } } } }
                }
              }
            }""";
    /** "Story & Art", "Story (vols 1-4)", "Art": not "Story Assistance", nor the "Original Creator" of a novel. */
    private static final Pattern AUTHOR_ROLE = Pattern.compile("(?:Story|Art)\\s*(?:&|\\(|$)");

    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(5))
            .build();
    private final ObjectMapper objectMapper = new ObjectMapper();

    @Override
    public boolean supports(EntityType entityType) {
        return MangaSources.ANILIST.feeds(entityType);
    }

    @Override
    public List<MetadataCandidate> search(String query) {
        try {
            return searchOrThrow(query);
        } catch (SourceUnavailableException e) {
            log.warn(e.getMessage());
            return List.of();
        }
    }

    private List<MetadataCandidate> searchOrThrow(String query) {
        return ask(QUERY, Map.of("q", query), this::parse);
    }

    /**
     * The mangas an author wrote or drew, the most read first.
     *
     * @throws SourceUnavailableException when AniList did not answer
     */
    public List<MetadataCandidate> worksBy(String author) {
        return ask(AUTHOR_QUERY, Map.of("q", author), this::parseWorksOfAuthor);
    }

    /** A work the readers of another one recommend, and how many votes this advice has. */
    public record ReaderPick(String fromMalId, MetadataCandidate work, int votes) {
    }

    /**
     * What the readers of these mangas recommend, novels left out.
     *
     * @param malIds the MyAnimeList ids of the mangas, 50 at most
     * @throws SourceUnavailableException when AniList did not answer
     */
    public List<ReaderPick> pickedByReadersOf(List<Integer> malIds) {
        return ask(READERS_QUERY, Map.of("ids", malIds), this::parseReaderPicks);
    }

    /**
     * Every name of a manga and of its authors, from its MyAnimeList id. The synonyms often hold the French title.
     *
     * @throws SourceUnavailableException when AniList did not answer
     */
    public Optional<SeriesNames> namesOf(String malId) {
        return malId.matches("\\d{1,9}") ? ask(NAMES_QUERY, Map.of("id", Integer.valueOf(malId)), this::parseNames) : Optional.empty();
    }

    /** Package-private for the tests. */
    Optional<SeriesNames> parseNames(String body) throws Exception {
        JsonNode media = objectMapper.readTree(body).path("data").path("Page").path("media").path(0);
        if (media.isMissingNode()) {
            return Optional.empty();
        }
        Set<String> titles = new LinkedHashSet<>();
        titles.add(media.path("title").path("romaji").asString(""));
        titles.add(media.path("title").path("english").asString(""));
        media.path("synonyms").forEach(name -> titles.add(name.asString("")));
        Set<String> authors = new LinkedHashSet<>();
        for (JsonNode edge : media.path("staff").path("edges")) {
            if (AUTHOR_ROLE.matcher(edge.path("role").asString("")).lookingAt()) {
                JsonNode name = edge.path("node").path("name");
                authors.add(name.path("full").asString(""));
                name.path("alternative").forEach(other -> authors.add(other.asString("").replaceAll("\\(.*?\\)", "").trim()));
            }
        }
        // A French library writes neither kanji nor Cyrillic; "Ikko" is too short to name one person.
        return Optional.of(new SeriesNames(titles.stream().filter(AniListMetadataProvider::isLatin).toList(),
                authors.stream().filter(name -> isLatin(name) && name.length() > 3).toList()));
    }

    private static boolean isLatin(String text) {
        return !text.isBlank() && text.codePoints().filter(Character::isLetter)
                .allMatch(letter -> Character.UnicodeScript.of(letter) == Character.UnicodeScript.LATIN);
    }

    private interface Reader<T> {
        T read(String body) throws Exception;
    }

    private <T> T ask(String graphQl, Map<String, Object> variables, Reader<T> reader) {
        try {
            String body = objectMapper.writeValueAsString(Map.of("query", graphQl, "variables", variables));
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(ENDPOINT))
                    .timeout(Duration.ofSeconds(8))
                    .header("Content-Type", "application/json")
                    .header("Accept", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(body))
                    .build();
            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() != 200) {
                throw new SourceUnavailableException("AniList answered " + response.statusCode() + " for the query " + variables);
            }
            return reader.read(response.body());
        } catch (SourceUnavailableException e) {
            throw e;
        } catch (Exception e) {
            throw new SourceUnavailableException("AniList call failed for " + variables + ": " + e.getMessage(), e);
        }
    }

    /** Package-private for the tests: an answer already in memory, without HTTP. */
    List<MetadataCandidate> parse(String body) throws Exception {
        return candidates(objectMapper.readTree(body).path("data").path("Page").path("media"));
    }

    /** Package-private for the tests. Leaves out what the person only assisted on, or only inspired. */
    List<MetadataCandidate> parseWorksOfAuthor(String body) throws Exception {
        List<JsonNode> works = new ArrayList<>();
        for (JsonNode edge : objectMapper.readTree(body).path("data").path("Page").path("staff").path(0)
                .path("staffMedia").path("edges")) {
            String role = edge.path("staffRole").asString("");
            if (role.startsWith("Story") || role.startsWith("Art")) {
                works.add(edge.path("node"));
            }
        }
        return candidates(works);
    }

    /** Package-private for the tests. */
    List<ReaderPick> parseReaderPicks(String body) throws Exception {
        List<ReaderPick> picks = new ArrayList<>();
        for (JsonNode media : objectMapper.readTree(body).path("data").path("Page").path("media")) {
            for (JsonNode node : media.path("recommendations").path("nodes")) {
                JsonNode work = node.path("mediaRecommendation");
                if ("MANGA".equals(work.path("type").asString("")) && !"NOVEL".equals(work.path("format").asString(""))) {
                    candidates(List.of(work)).forEach(candidate -> picks.add(new ReaderPick(
                            media.path("idMal").asString(""), candidate, node.path("rating").asInt(0))));
                }
            }
        }
        return picks;
    }

    private static List<MetadataCandidate> candidates(Iterable<JsonNode> works) {
        List<MetadataCandidate> candidates = new ArrayList<>();
        for (JsonNode media : works) {
            String id = media.path("id").asString(null);
            JsonNode titles = media.path("title");
            String romaji = lisible(texte(titles, "romaji"));
            String english = lisible(texte(titles, "english"));
            String title = romaji != null ? romaji : english;
            // No adult work among the suggestions (2026-12-11): the query asks AniList, and we check again.
            if (id == null || title == null || media.path("isAdult").asBoolean(false)) {
                continue;
            }
            // Same keys as Jikan (see JikanMetadataProvider.parse): everything
            // that reads a candidate - subtitle of the list, French title
            // resolution, volume search - finds them in their place.
            Map<String, Object> attrs = new LinkedHashMap<>();
            attrs.put("mediaType", libelleFormat(media.path("format").asString(null)));
            attrs.put("titleRomaji", title);
            if (english != null) {
                attrs.put("titleEnglish", english);
            }
            String natif = texte(titles, "native");
            if (natif != null) {
                attrs.put("titleJapanese", natif);
                attrs.put("originalTitle", natif);
            }
            if (media.path("startDate").path("year").isNumber()) {
                attrs.put("startYear", String.valueOf(media.path("startDate").path("year").asInt()));
            }
            String status = media.path("status").asString(null);
            if (status != null) {
                attrs.put("seriesStatus", status);
            }
            if (media.path("volumes").isNumber()) {
                attrs.put("totalVolumes", media.path("volumes").asInt());
            }
            if (media.path("idMal").isNumber()) {
                attrs.put("malId", media.path("idMal").asString());
            }
            String mangaka = mangaka(media.path("staff").path("edges"));
            if (mangaka != null) {
                attrs.put("mangaka", mangaka);
            }
            String imageUrl = texte(media.path("coverImage"), "large");
            candidates.add(new MetadataCandidate("ANILIST", id, title, imageUrl, attrs));
        }
        return candidates;
    }

    /**
     * The author in the sense of Jikan (a single name): who does the story AND the
     * drawing first, then the story alone, then the drawing - never the
     * "original creator" of a derived work, who did not write this book.
     */
    private static String mangaka(JsonNode edges) {
        String[] priorites = {"Story & Art", "Story", "Art", "Illustration"};
        for (String role : priorites) {
            for (JsonNode edge : edges) {
                String r = edge.path("role").asString("");
                if (r.startsWith(role)) {
                    String nom = edge.path("node").path("name").path("full").asString(null);
                    if (nom != null && !nom.isBlank()) {
                        return nom;
                    }
                }
            }
        }
        return null;
    }

    /** The vocabulary of Jikan ("Manga", "Light Novel", "One-shot"), for a uniform subtitle in the list. */
    private static String libelleFormat(String format) {
        if (format == null) {
            return "Manga";
        }
        return switch (format) {
            case "NOVEL" -> "Light Novel";
            case "ONE_SHOT" -> "One-shot";
            default -> "Manga";
        };
    }

    /**
     * AniList sometimes takes the styling of the publisher, all in capitals
     * ("BORUTO: NARUTO NEXT GENERATIONS") where MyAnimeList writes "Boruto:
     * Naruto Next Generations". A title WITHOUT any lowercase letter is put back in
     * title case - the others are not touched, an isolated capital
     * possibly being intended ("JoJo").
     */
    static String lisible(String titre) {
        if (titre == null || titre.chars().anyMatch(Character::isLowerCase)
                || titre.chars().noneMatch(Character::isLetter)) {
            return titre;
        }
        StringBuilder sb = new StringBuilder(titre.length());
        boolean debutDeMot = true;
        for (char c : titre.toCharArray()) {
            if (Character.isLetter(c)) {
                sb.append(debutDeMot ? Character.toUpperCase(c) : Character.toLowerCase(c));
                debutDeMot = false;
            } else {
                sb.append(c);
                debutDeMot = !Character.isDigit(c);
            }
        }
        return sb.toString();
    }

    private static String texte(JsonNode node, String champ) {
        String v = node.path(champ).asString(null);
        return v == null || v.isBlank() ? null : v;
    }
}
