package com.iozycore.core.gemini;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

/**
 * Durable storage of the model's answers (table {@code ai_response_cache},
 * V51). It survives restarts: the free tier counts its quota per day, not per
 * run of the server.
 *
 * <p>{@code ownerId} is null for a shared answer and names the account for a
 * per-account one. A lookup only sees the rows of exactly this scope: a shared
 * lookup never reads an account's answer, and an account never reads another's.
 */
public interface AiResponseCache {

    /** A stored answer: the model's text and when it was written. */
    record Entry(String answer, Instant createdAt) {
    }

    /** The answer stored under this key and scope, if it has not expired at {@code now}. */
    Optional<Entry> find(String cacheKey, UUID ownerId, Instant now);

    /** Stores or replaces the answer under this key and scope. */
    void store(String cacheKey, UUID ownerId, String kind, String model, int promptVersion, String answer,
               Instant createdAt, Instant expiresAt);
}
