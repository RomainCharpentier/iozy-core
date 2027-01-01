package com.iozycore.core.metadata.general;

import com.iozycore.core.metadata.SourceUnavailableException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.Collection;
import java.util.HashMap;
import java.util.Map;
import java.util.stream.Collectors;

/** The covers Open Library has for these books, in one request for all the ISBNs. No key. */
public final class OpenLibraryImages {

    public static final String CODE = "OPEN_LIBRARY";
    public static final String LABEL = "Open Library";
    private static final String BOOKS_URL = "https://openlibrary.org/api/books?format=json&jscmd=data&bibkeys=";
    private static final String KEY = "ISBN:";
    private static final HttpClient CLIENT = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();

    private OpenLibraryImages() {
    }

    /**
     * @param isbns digits and X only: nothing to encode
     * @throws SourceUnavailableException when Open Library does not answer
     */
    public static Map<String, String> coversOf(Collection<String> isbns) {
        if (isbns.isEmpty()) {
            return Map.of();
        }
        String keys = isbns.stream().distinct().map(KEY::concat).collect(Collectors.joining(","));
        try {
            HttpResponse<String> response = CLIENT.send(HttpRequest.newBuilder(URI.create(BOOKS_URL + keys))
                    .timeout(Duration.ofSeconds(15))
                    .header("User-Agent", "IozyCore (personal collection manager)")
                    .build(), HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() != 200) {
                throw new SourceUnavailableException("Open Library answered " + response.statusCode());
            }
            return parse(response.body());
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new SourceUnavailableException("Open Library call interrupted");
        } catch (java.io.IOException e) {
            throw new SourceUnavailableException("Open Library did not answer: " + e.getMessage(), e);
        }
    }

    static Map<String, String> parse(String body) {
        Map<String, String> covers = new HashMap<>();
        for (Map.Entry<String, JsonNode> book : new ObjectMapper().readTree(body).properties()) {
            String url = book.getValue().path("cover").path("large").asString("");
            if (url.startsWith("https://covers.openlibrary.org/")) {
                covers.put(book.getKey().substring(KEY.length()), url);
            }
        }
        return covers;
    }
}
