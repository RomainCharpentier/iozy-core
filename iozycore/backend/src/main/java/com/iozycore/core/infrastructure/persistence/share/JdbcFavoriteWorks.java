package com.iozycore.core.infrastructure.persistence.share;

import com.iozycore.core.domain.share.FavoriteWorks;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

/** Native SQL: the owner is named in each query, @TenantId does not apply here. */
@Repository
@RequiredArgsConstructor
public class JdbcFavoriteWorks implements FavoriteWorks {

    private final JdbcTemplate jdbc;

    @Override
    public List<UUID> of(UUID ownerId) {
        return jdbc.queryForList("SELECT entity_id FROM favorite_work WHERE owner_id = ? ORDER BY created_at, entity_id",
                UUID.class, ownerId);
    }

    @Override
    public void add(UUID ownerId, UUID entityId) {
        // clock_timestamp, not the default now(): two adds in one transaction keep their order.
        jdbc.update("INSERT INTO favorite_work (owner_id, entity_id, created_at) VALUES (?, ?, clock_timestamp()) "
                + "ON CONFLICT DO NOTHING", ownerId, entityId);
    }

    @Override
    public void addBefore(UUID ownerId, UUID entityId, UUID next) {
        jdbc.update("INSERT INTO favorite_work (owner_id, entity_id, created_at) VALUES (?, ?, COALESCE("
                + "(SELECT created_at - interval '1 microsecond' FROM favorite_work WHERE owner_id = ? AND entity_id = ?), "
                + "clock_timestamp())) ON CONFLICT DO NOTHING", ownerId, entityId, ownerId, next);
    }

    @Override
    public void remove(UUID ownerId, UUID entityId) {
        jdbc.update("DELETE FROM favorite_work WHERE owner_id = ? AND entity_id = ?", ownerId, entityId);
    }
}
