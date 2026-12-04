package com.iozycore.core.infrastructure.persistence.ai;

import com.iozycore.core.gemini.AiResponseCache;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

/**
 * {@link AiResponseCache} on the table {@code ai_response_cache} (V51), in
 * native SQL. {@code @TenantId} does not apply here, so every statement names
 * {@code owner_id} itself: {@code IS NOT DISTINCT FROM} matches a shared row
 * (null) to a shared lookup only, and an account's row to this account only.
 */
@Repository
@RequiredArgsConstructor
public class JdbcAiResponseCache implements AiResponseCache {

    private final JdbcTemplate jdbc;

    @Override
    public Optional<Entry> find(String cacheKey, UUID ownerId, Instant now) {
        return jdbc.query("""
                        SELECT answer, created_at FROM ai_response_cache
                        WHERE cache_key = ? AND owner_id IS NOT DISTINCT FROM CAST(? AS uuid) AND expires_at > ?
                        """,
                (row, i) -> new Entry(row.getString("answer"), row.getTimestamp("created_at").toInstant()),
                cacheKey, ownerId, Timestamp.from(now)).stream().findFirst();
    }

    @Override
    public void store(String cacheKey, UUID ownerId, String kind, String model, int promptVersion, String answer,
                      Instant createdAt, Instant expiresAt) {
        // Expired rows are only dead weight: they go when a new answer comes in.
        jdbc.update("DELETE FROM ai_response_cache WHERE expires_at <= ?", Timestamp.from(createdAt));
        jdbc.update("""
                        INSERT INTO ai_response_cache
                            (id, owner_id, cache_key, kind, model, prompt_version, answer, created_at, expires_at)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                        ON CONFLICT (owner_id, cache_key) DO UPDATE SET
                            kind = EXCLUDED.kind, model = EXCLUDED.model, prompt_version = EXCLUDED.prompt_version,
                            answer = EXCLUDED.answer, created_at = EXCLUDED.created_at,
                            expires_at = EXCLUDED.expires_at
                        """,
                UUID.randomUUID(), ownerId, cacheKey, kind, model, promptVersion, answer,
                Timestamp.from(createdAt), Timestamp.from(expiresAt));
    }
}
