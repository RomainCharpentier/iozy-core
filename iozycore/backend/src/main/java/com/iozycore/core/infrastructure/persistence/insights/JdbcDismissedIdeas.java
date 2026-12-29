package com.iozycore.core.infrastructure.persistence.insights;

import com.iozycore.core.domain.insights.DismissedIdeas;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

/** Native SQL: the owner is named in each query, @TenantId does not apply here. */
@Repository
@RequiredArgsConstructor
public class JdbcDismissedIdeas implements DismissedIdeas {

    private final JdbcTemplate jdbc;

    @Override
    public List<String> of(UUID ownerId) {
        return jdbc.queryForList("SELECT title FROM dismissed_idea WHERE owner_id = ? ORDER BY created_at, title",
                String.class, ownerId);
    }

    @Override
    public void add(UUID ownerId, String title) {
        jdbc.update("INSERT INTO dismissed_idea (owner_id, title) VALUES (?, ?) ON CONFLICT DO NOTHING", ownerId, title);
    }

    @Override
    public void remove(UUID ownerId, String title) {
        jdbc.update("DELETE FROM dismissed_idea WHERE owner_id = ? AND title = ?", ownerId, title);
    }
}
