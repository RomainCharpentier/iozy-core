package com.iozycore.manga.metadata.openlibrary;

import com.iozycore.core.domain.catalog.EntityType;
import com.iozycore.manga.metadata.CoversByIsbn;
import com.iozycore.manga.metadata.MangaSources;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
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

/** Open Library often has the old printings whose BnF image is dead. One request for all the ISBNs. */
@Component
@Slf4j
public class OpenLibraryCovers implements CoversByIsbn {

    private static final String BOOKS_URL = "https://openlibrary.org/api/books?format=json&jscmd=data&bibkeys=";
    private static final String KEY = "ISBN:";

    private final HttpClient httpClient = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();
    private final ObjectMapper objectMapper = new ObjectMapper();

    @Override
    public Map<String, String> coversOf(EntityType entityType, Collection<String> isbns) {
        if (isbns.isEmpty() || !MangaSources.OPEN_LIBRARY.feeds(entityType)) {
            return Map.of();
        }
        // The callers give normalized ISBNs (digits and X only): nothing to encode.
        String keys = isbns.stream().distinct().map(KEY::concat).collect(Collectors.joining(","));
        try {
            HttpResponse<String> response = httpClient.send(HttpRequest.newBuilder(URI.create(BOOKS_URL + keys))
                    .timeout(Duration.ofSeconds(15))
                    .header("User-Agent", "IozyCore (auto-hebergement personnel)")
                    .build(), HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() != 200) {
                log.warn("Open Library answered {} for the covers of {} ISBNs", response.statusCode(), isbns.size());
                return Map.of();
            }
            return parse(response.body());
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return Map.of();
        } catch (Exception e) {
            log.warn("Open Library covers not read: {}", e.getMessage());
            return Map.of();
        }
    }

    Map<String, String> parse(String body) {
        Map<String, String> covers = new HashMap<>();
        for (Map.Entry<String, JsonNode> book : objectMapper.readTree(body).properties()) {
            String url = book.getValue().path("cover").path("large").asString("");
            if (url.startsWith("https://covers.openlibrary.org/")) {
                covers.put(book.getKey().substring(KEY.length()), url);
            }
        }
        return covers;
    }
}
