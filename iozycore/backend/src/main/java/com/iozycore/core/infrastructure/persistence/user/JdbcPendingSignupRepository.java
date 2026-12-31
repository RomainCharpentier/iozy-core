package com.iozycore.core.infrastructure.persistence.user;

import com.iozycore.core.domain.user.PendingSignupRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.Optional;

/** Not a private table: nobody owns a request before its account exists. */
@Repository
@RequiredArgsConstructor
public class JdbcPendingSignupRepository implements PendingSignupRepository {

    private final JdbcTemplate jdbc;

    @Override
    public void add(String tokenHash, PendingSignup signup, Instant expiresAt, Instant now) {
        jdbc.update("DELETE FROM pending_signup WHERE expires_at <= ?", Timestamp.from(now));
        jdbc.update("INSERT INTO pending_signup (token_hash, email, password_hash, pseudo, friend_invitation, expires_at) VALUES (?, ?, ?, ?, ?, ?)",
                tokenHash, signup.email(), signup.passwordHash(), signup.pseudo(), signup.friendInvitation(), Timestamp.from(expiresAt));
    }

    @Override
    public Optional<PendingSignup> consume(String tokenHash, Instant now) {
        Optional<PendingSignup> found = jdbc.query(
                "DELETE FROM pending_signup WHERE token_hash = ? AND expires_at > ? RETURNING email, password_hash, pseudo, friend_invitation",
                (row, i) -> new PendingSignup(row.getString(1), row.getString(2), row.getString(3), row.getString(4)),
                tokenHash, Timestamp.from(now)).stream().findFirst();
        found.ifPresent(signup -> jdbc.update("DELETE FROM pending_signup WHERE email = ?", signup.email()));
        return found;
    }
}
