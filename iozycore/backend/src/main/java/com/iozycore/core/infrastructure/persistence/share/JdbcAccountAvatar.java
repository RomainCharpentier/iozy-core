package com.iozycore.core.infrastructure.persistence.share;

import com.iozycore.core.domain.share.AccountAvatar;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

/** Native SQL: the owner is named in each query, @TenantId does not apply here. */
@Repository
@RequiredArgsConstructor
public class JdbcAccountAvatar implements AccountAvatar {

    private final JdbcTemplate jdbc;

    @Override
    public Optional<Avatar> find(UUID ownerId) {
        return jdbc.query("SELECT image, updated_at FROM account_avatar WHERE owner_id = ?",
                (rs, i) -> new Avatar(rs.getBytes("image"), rs.getTimestamp("updated_at").toInstant()), ownerId)
                .stream().findFirst();
    }

    @Override
    public Optional<Instant> updatedAt(UUID ownerId) {
        return jdbc.query("SELECT updated_at FROM account_avatar WHERE owner_id = ?",
                (rs, i) -> rs.getTimestamp("updated_at").toInstant(), ownerId).stream().findFirst();
    }

    @Override
    public void save(UUID ownerId, byte[] jpeg, Instant at) {
        jdbc.update("INSERT INTO account_avatar (owner_id, image, updated_at) VALUES (?, ?, ?) "
                + "ON CONFLICT (owner_id) DO UPDATE SET image = EXCLUDED.image, updated_at = EXCLUDED.updated_at",
                ownerId, jpeg, Timestamp.from(at));
    }

    @Override
    public void delete(UUID ownerId) {
        jdbc.update("DELETE FROM account_avatar WHERE owner_id = ?", ownerId);
    }
}
