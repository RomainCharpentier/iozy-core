package com.iozycore.core.infrastructure.persistence.share;

import com.iozycore.core.domain.share.GiftReservations;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

/** Native SQL: the owner of the wishes is named in the query, @TenantId would hide them from the giver. */
@Repository
@RequiredArgsConstructor
public class JdbcGiftReservations implements GiftReservations {

    private final JdbcTemplate jdbc;

    @Override
    public List<Wish> of(UUID owner) {
        // The length first: "Tome 2" before "Tome 10".
        return jdbc.query("""
                        SELECT w.id, w.entity_id, v.label, g.giver_id
                        FROM wishlist_entry w
                        LEFT JOIN variant v ON v.id = w.variant_id
                        LEFT JOIN gift_reservation g ON g.wish_id = w.id
                        WHERE w.owner_id = ?
                        ORDER BY w.entity_id, length(v.label), v.label""",
                (row, i) -> new Wish(row.getObject("id", UUID.class), row.getObject("entity_id", UUID.class),
                        row.getString("label"), row.getObject("giver_id", UUID.class)),
                owner);
    }

    @Override
    public boolean take(UUID wish, UUID giver) {
        // Taking twice one's own gift changes nothing, and counts as one row.
        return jdbc.update("INSERT INTO gift_reservation (wish_id, giver_id) VALUES (?, ?) "
                + "ON CONFLICT (wish_id) DO UPDATE SET giver_id = EXCLUDED.giver_id "
                + "WHERE gift_reservation.giver_id = EXCLUDED.giver_id", wish, giver) > 0;
    }

    @Override
    public void release(UUID wish, UUID giver) {
        jdbc.update("DELETE FROM gift_reservation WHERE wish_id = ? AND giver_id = ?", wish, giver);
    }

    @Override
    public void releaseBetween(UUID one, UUID other) {
        jdbc.update("DELETE FROM gift_reservation g USING wishlist_entry w WHERE w.id = g.wish_id "
                + "AND ((w.owner_id = ? AND g.giver_id = ?) OR (w.owner_id = ? AND g.giver_id = ?))",
                one, other, other, one);
    }
}
