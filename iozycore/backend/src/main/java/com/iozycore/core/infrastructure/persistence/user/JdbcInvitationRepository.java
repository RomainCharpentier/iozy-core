package com.iozycore.core.infrastructure.persistence.user;

import com.iozycore.core.domain.user.InvitationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

/** Not a private table: an invitation belongs to the instance, and is used by someone without an account. */
@Repository
@RequiredArgsConstructor
public class JdbcInvitationRepository implements InvitationRepository {

    private static final String FRIEND_LINK = "WHERE token_hash = ? AND expires_at > ? AND friend";

    /** A link stops creating accounts when its author is no longer an administrator. */
    private static final String USABLE = "WHERE token_hash = ? AND expires_at > ?"
            + " AND created_by IN (SELECT id FROM app_user WHERE is_admin)";

    private final JdbcTemplate jdbc;

    @Override
    public void add(String tokenHash, UUID createdBy, Instant expiresAt, Instant now) {
        add(tokenHash, createdBy, expiresAt, now, false);
    }

    @Override
    public void addForFriend(String tokenHash, UUID createdBy, Instant expiresAt, Instant now) {
        add(tokenHash, createdBy, expiresAt, now, true);
    }

    private void add(String tokenHash, UUID createdBy, Instant expiresAt, Instant now, boolean friend) {
        jdbc.update("DELETE FROM invitation WHERE expires_at <= ?", Timestamp.from(now));
        jdbc.update("INSERT INTO invitation (token_hash, created_by, expires_at, friend) VALUES (?, ?, ?, ?)",
                tokenHash, createdBy, Timestamp.from(expiresAt), friend);
    }

    @Override
    public Optional<UUID> friendAuthor(String tokenHash, Instant now) {
        return jdbc.queryForList("SELECT created_by FROM invitation " + FRIEND_LINK, UUID.class,
                tokenHash, Timestamp.from(now)).stream().findFirst();
    }

    @Override
    public Optional<UUID> consumeForFriend(String tokenHash, Instant now) {
        return jdbc.queryForList("DELETE FROM invitation " + FRIEND_LINK + " RETURNING created_by", UUID.class,
                tokenHash, Timestamp.from(now)).stream().findFirst();
    }

    @Override
    public boolean isWaiting(String tokenHash, Instant now) {
        return Boolean.TRUE.equals(jdbc.queryForObject(
                "SELECT EXISTS (SELECT 1 FROM invitation " + USABLE + ")",
                Boolean.class, tokenHash, Timestamp.from(now)));
    }

    @Override
    public boolean consume(String tokenHash, Instant now) {
        return jdbc.update("DELETE FROM invitation " + USABLE,
                tokenHash, Timestamp.from(now)) == 1;
    }
}
