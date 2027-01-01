package com.iozycore.core.metadata.general;

import com.iozycore.core.metadata.SourceUnavailableException;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;

/** One GET to a source open to everyone. Anything but an answer is a {@link SourceUnavailableException}. */
final class SourceHttp {

    private static final HttpClient CLIENT = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(3)).build();

    private SourceHttp() {
    }

    /** The source refuses a caller that asks too fast. */
    static final class InAHurry extends SourceUnavailableException {
        private InAHurry(String message) {
            super(message);
        }
    }

    static String get(String url, Object... parameters) {
        return get(Duration.ofSeconds(6), url, parameters);
    }

    static String get(Duration patience, String url, Object... parameters) {
        Object[] encoded = java.util.Arrays.stream(parameters)
                .map(value -> URLEncoder.encode(value.toString(), StandardCharsets.UTF_8)).toArray();
        URI uri = URI.create(url.formatted(encoded));
        try {
            HttpResponse<String> response = CLIENT.send(HttpRequest.newBuilder(uri).timeout(patience)
                    .header("User-Agent", "IozyCore (personal collection manager)").GET().build(),
                    HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() == 429) {
                throw new InAHurry(uri.getHost() + " answered 429");
            }
            if (response.statusCode() != 200) {
                throw new SourceUnavailableException(uri.getHost() + " answered " + response.statusCode());
            }
            return response.body();
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new SourceUnavailableException(uri.getHost() + " call interrupted");
        } catch (java.io.IOException e) {
            throw new SourceUnavailableException(uri.getHost() + " did not answer: " + e.getMessage(), e);
        }
    }
}
