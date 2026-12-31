package com.iozycore.core.infrastructure.persistence.share;

import com.iozycore.core.domain.share.Friendships;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

/** Native SQL: both accounts are named in each query, @TenantId does not apply here. */
@Repository
@RequiredArgsConstructor
public class JdbcFriendships implements Friendships {

    private static final RowMapper<Link> LINK = (row, i) -> new Link(
            row.getObject("owner_id", UUID.class), row.getObject("friend_id", UUID.class),
            row.getTimestamp("accepted_at") != null);

    private final JdbcTemplate jdbc;

    @Override
    public Optional<Link> between(UUID one, UUID other) {
        return jdbc.query("SELECT owner_id, friend_id, accepted_at FROM friendship "
                        + "WHERE (owner_id = ? AND friend_id = ?) OR (owner_id = ? AND friend_id = ?)",
                LINK, one, other, other, one).stream().findFirst();
    }

    @Override
    public List<Link> of(UUID account) {
        return jdbc.query("SELECT owner_id, friend_id, accepted_at FROM friendship WHERE owner_id = ? OR friend_id = ?",
                LINK, account, account);
    }

    @Override
    public void request(UUID requester, UUID addressee) {
        jdbc.update("INSERT INTO friendship (owner_id, friend_id) VALUES (?, ?) ON CONFLICT DO NOTHING",
                requester, addressee);
    }

    @Override
    public void accept(UUID requester, UUID addressee) {
        jdbc.update("UPDATE friendship SET accepted_at = now() WHERE owner_id = ? AND friend_id = ? AND accepted_at IS NULL",
                requester, addressee);
    }

    @Override
    public void befriend(UUID one, UUID other) {
        accept(one, other);
        accept(other, one);
        jdbc.update("INSERT INTO friendship (owner_id, friend_id, accepted_at) VALUES (?, ?, now()) ON CONFLICT DO NOTHING",
                one, other);
    }

    @Override
    public void remove(UUID one, UUID other) {
        jdbc.update("DELETE FROM friendship WHERE (owner_id = ? AND friend_id = ?) OR (owner_id = ? AND friend_id = ?)",
                one, other, other, one);
    }
}
