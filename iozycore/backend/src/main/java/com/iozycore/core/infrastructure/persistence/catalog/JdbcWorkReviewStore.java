package com.iozycore.core.infrastructure.persistence.catalog;

import com.iozycore.core.application.review.WorkReviewStore;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Repository
@RequiredArgsConstructor
public class JdbcWorkReviewStore implements WorkReviewStore {

    private final JdbcTemplate jdbc;

    @Override
    public void add(UUID entityId, Instant now) {
        jdbc.update("INSERT INTO work_review (entity_id, created_at) VALUES (?, ?) ON CONFLICT DO NOTHING",
                entityId, Timestamp.from(now));
    }

    @Override
    public boolean isPending(UUID entityId) {
        return Boolean.TRUE.equals(jdbc.queryForObject(
                "SELECT EXISTS (SELECT 1 FROM work_review WHERE entity_id = ?)", Boolean.class, entityId));
    }

    @Override
    public List<Pending> pending() {
        return jdbc.query("SELECT entity_id, created_at, doubt FROM work_review ORDER BY created_at",
                (row, i) -> new Pending(row.getObject("entity_id", UUID.class),
                        row.getTimestamp("created_at").toInstant(), row.getString("doubt")));
    }

    @Override
    public List<UUID> toAsk(Instant askedBefore, int limit) {
        return jdbc.queryForList("""
                SELECT entity_id FROM work_review
                WHERE doubt IS NULL AND (asked_at IS NULL OR asked_at < ?) ORDER BY created_at LIMIT ?""",
                UUID.class, Timestamp.from(askedBefore), limit);
    }

    @Override
    public void asked(UUID entityId, Instant now, String doubt) {
        jdbc.update("UPDATE work_review SET asked_at = ?, doubt = ? WHERE entity_id = ?",
                Timestamp.from(now), doubt, entityId);
    }

    @Override
    public void confirm(UUID entityId) {
        jdbc.update("DELETE FROM work_review WHERE entity_id = ?", entityId);
    }
}
