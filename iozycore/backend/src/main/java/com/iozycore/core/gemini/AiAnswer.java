package com.iozycore.core.gemini;

import java.time.Instant;
import java.util.Optional;

/**
 * What {@link GeminiClient} returns: a read answer, or why there is none.
 *
 * @param value    the answer, read by the caller; null when there is none
 * @param status   200 with an answer; the HTTP status of a refusal (429 = quota, 503 = overloaded);
 *                 {@link #NOT_CONFIGURED} without a key; {@link #FAILED} for a network error or an
 *                 answer that could not be read
 * @param cachedAt when the answer was first written, if it comes from the cache; null when the
 *                 model has just written it
 */
public record AiAnswer<T>(T value, int status, Instant cachedAt) {

    public static final int NOT_CONFIGURED = 0;
    public static final int FAILED = -1;

    static <T> AiAnswer<T> fresh(T value) {
        return new AiAnswer<>(value, 200, null);
    }

    static <T> AiAnswer<T> cached(T value, Instant cachedAt) {
        return new AiAnswer<>(value, 200, cachedAt);
    }

    static <T> AiAnswer<T> failed(int status) {
        return new AiAnswer<>(null, status, null);
    }

    public Optional<T> optional() {
        return Optional.ofNullable(value);
    }

    public boolean hasValue() {
        return value != null;
    }

    public boolean fromCache() {
        return cachedAt != null;
    }

    /** The daily quota of the key is used up: trying again now would not help. */
    public boolean quotaExceeded() {
        return status == 429;
    }
}
