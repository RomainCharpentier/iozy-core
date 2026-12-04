package com.iozycore.core.testing;

import com.iozycore.core.gemini.AiResponseCache;

import java.time.Instant;
import java.util.HashMap;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.UUID;

/** {@link AiResponseCache} in memory, with the same scope rule as the SQL one: exact owner (or shared) match. */
public class InMemoryAiResponseCache implements AiResponseCache {

    private record Key(String cacheKey, UUID ownerId) {
    }

    private record Row(String kind, String model, int promptVersion, String answer, Instant createdAt,
                       Instant expiresAt) {
    }

    private final Map<Key, Row> rows = new HashMap<>();

    @Override
    public Optional<Entry> find(String cacheKey, UUID ownerId, Instant now) {
        Row row = rows.get(new Key(cacheKey, ownerId));
        return row == null || !row.expiresAt().isAfter(now)
                ? Optional.empty()
                : Optional.of(new Entry(row.answer(), row.createdAt()));
    }

    @Override
    public void store(String cacheKey, UUID ownerId, String kind, String model, int promptVersion, String answer,
                      Instant createdAt, Instant expiresAt) {
        rows.put(new Key(cacheKey, ownerId), new Row(kind, model, promptVersion, answer, createdAt, expiresAt));
    }

    public int size() {
        return rows.size();
    }

    /** How many rows belong to this owner (null: the shared ones). */
    public long rowsOf(UUID ownerId) {
        return rows.keySet().stream().filter(key -> Objects.equals(key.ownerId(), ownerId)).count();
    }
}
