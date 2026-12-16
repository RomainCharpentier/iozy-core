package com.iozycore.core.infrastructure.persistence.share;

import com.iozycore.core.domain.share.SharedActivity;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Native SQL: the owners are named in each query, @TenantId does not apply
 * here. {@link #latest} and {@link #commentsOn} read the rows of OTHER accounts
 * on purpose, the ones their caller allows.
 */
@Repository
@RequiredArgsConstructor
public class JdbcSharedActivity implements SharedActivity {

    /** A first import is hundreds of works in one day: it must not push everyone else off the wall. */
    private static final int PER_ACCOUNT_AND_DAY = 4;

    /**
     * One line per account and work: the latest news, and on the same day the
     * strongest (finished, then rated, then added). Only what is said of the
     * whole work counts: a volume read is not a series finished, nor its rating
     * the one of the series. Of two on the same day, the one with an open comment
     * is kept. A work in progress has no rating to announce yet. The day after today
     * is let through, for a browser ahead of the server's clock; a date typed
     * further is not news and would stay first for years.
     */
    private static final String LATEST = """
            WITH news AS (
                SELECT owner_id, entity_id, created_at AS at, 'ADDED' AS kind, 0 AS weight, NULL::smallint AS rating,
                       NULL::text AS comment
                FROM ownership
                WHERE owner_id IN (:owners) AND status = 'OWNED'
                UNION ALL
                SELECT owner_id, entity_id, occurred_at,
                       CASE WHEN done THEN 'FINISHED' ELSE 'RATED' END, CASE WHEN done THEN 2 ELSE 1 END, rating,
                       CASE WHEN shared THEN comment END
                FROM (SELECT *, experience_type IN ('FINISHED', 'READ', 'WATCHED', 'LISTENED') AS done
                      FROM experience
                      WHERE owner_id IN (:owners) AND variant_id IS NULL AND experience_type <> 'IN_PROGRESS'
                        AND occurred_at <= CURRENT_DATE + 1) AS lived
                WHERE done OR rating IS NOT NULL OR shared
            ), latest AS (
                SELECT DISTINCT ON (owner_id, entity_id) * FROM news
                ORDER BY owner_id, entity_id, at::date DESC, weight DESC, (comment IS NULL), rating DESC NULLS LAST
            ), placed AS (
                SELECT *, row_number() OVER (PARTITION BY owner_id, at::date
                                             ORDER BY weight DESC, at DESC, entity_id) AS place
                FROM latest
            )
            SELECT placed.*, at::date AS day, e.title, e.attributes ->> 'coverImageUrl' AS cover
            FROM placed JOIN entity e ON e.id = placed.entity_id
            WHERE place <= :perDay
            ORDER BY day DESC, place, owner_id
            LIMIT :limit
            """;

    private final NamedParameterJdbcTemplate jdbc;

    @Override
    public boolean isShared(UUID ownerId) {
        return Boolean.TRUE.equals(jdbc.queryForObject(
                "SELECT EXISTS (SELECT 1 FROM shared_activity WHERE owner_id = :owner)",
                Map.of("owner", ownerId), Boolean.class));
    }

    @Override
    public void setShared(UUID ownerId, boolean shared) {
        jdbc.update(shared
                ? "INSERT INTO shared_activity (owner_id) VALUES (:owner) ON CONFLICT (owner_id) DO NOTHING"
                : "DELETE FROM shared_activity WHERE owner_id = :owner", Map.of("owner", ownerId));
    }

    @Override
    public List<News> latest(Collection<UUID> ownerIds, int limit) {
        return jdbc.query(LATEST, Map.of("owners", ownerIds, "perDay", PER_ACCOUNT_AND_DAY, "limit", limit),
                (row, i) -> new News(row.getObject("owner_id", UUID.class), row.getObject("entity_id", UUID.class),
                        row.getString("title"), row.getString("cover"), Kind.valueOf(row.getString("kind")),
                        row.getObject("rating", Integer.class), row.getString("comment"),
                        row.getObject("day", LocalDate.class)));
    }

    @Override
    public List<Comment> commentsOn(UUID entityId, Collection<UUID> ownerIds) {
        return jdbc.query("""
                        SELECT owner_id, variant_id, rating, comment FROM experience
                        WHERE entity_id = :entity AND owner_id IN (:owners) AND shared
                        ORDER BY occurred_at DESC, id""",
                Map.of("entity", entityId, "owners", ownerIds),
                (row, i) -> new Comment(row.getObject("owner_id", UUID.class), row.getObject("variant_id", UUID.class),
                        row.getObject("rating", Integer.class), row.getString("comment")));
    }
}
