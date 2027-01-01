package com.iozycore.core.infrastructure.persistence.catalog;

import com.iozycore.core.application.review.CatalogueCheck;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

@Repository
@RequiredArgsConstructor
public class JdbcCatalogueCheckStore implements CatalogueCheck.Store {

    private final JdbcTemplate jdbc;

    @Override
    public Map<UUID, Line> all() {
        Map<UUID, Line> lines = new HashMap<>();
        jdbc.query("SELECT entity_id, solid, reported FROM catalogue_check", row -> {
            lines.put(row.getObject("entity_id", UUID.class), new Line(row.getInt("solid"), row.getInt("reported")));
        });
        return lines;
    }

    /** Nothing is written for a work deleted meanwhile. */
    @Override
    public void save(UUID entityId, Line line) {
        jdbc.update("""
                INSERT INTO catalogue_check (entity_id, solid, reported) SELECT id, ?, ? FROM entity WHERE id = ?
                ON CONFLICT (entity_id) DO UPDATE SET solid = excluded.solid, reported = excluded.reported""",
                line.solid(), line.reported(), entityId);
    }
}
