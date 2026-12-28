package com.iozycore.core.infrastructure.persistence.work;

import com.iozycore.core.domain.work.WorkRemarks;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.util.HashMap;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

/** Native SQL: the owner is named in each query, @TenantId does not apply here. */
@Repository
@RequiredArgsConstructor
public class JdbcWorkRemarks implements WorkRemarks {

    private final JdbcTemplate jdbc;

    @Override
    public Optional<String> find(UUID ownerId, UUID entityId) {
        return jdbc.queryForList("SELECT body FROM work_remark WHERE owner_id = ? AND entity_id = ?", String.class,
                ownerId, entityId).stream().findFirst();
    }

    @Override
    public Map<UUID, String> of(UUID ownerId) {
        Map<UUID, String> remarks = new HashMap<>();
        jdbc.query("SELECT entity_id, body FROM work_remark WHERE owner_id = ?",
                row -> { remarks.put(row.getObject("entity_id", UUID.class), row.getString("body")); }, ownerId);
        return remarks;
    }

    @Override
    public void save(UUID ownerId, UUID entityId, String text) {
        if (text == null || text.isBlank()) {
            jdbc.update("DELETE FROM work_remark WHERE owner_id = ? AND entity_id = ?", ownerId, entityId);
            return;
        }
        jdbc.update("INSERT INTO work_remark (entity_id, owner_id, body) VALUES (?, ?, ?) "
                + "ON CONFLICT (entity_id, owner_id) DO UPDATE SET body = excluded.body, updated_at = now()",
                entityId, ownerId, text.trim());
    }
}
