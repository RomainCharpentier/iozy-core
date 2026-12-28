package com.iozycore.manga.infrastructure.catalog;

import com.iozycore.core.application.merge.WorkMergeHook;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

/**
 * The reference editions of two series that become one, and the purchase
 * analyses that name them. Two editions of the same name become one; the
 * prices recorded on either side stay, for every account.
 */
@Component
@RequiredArgsConstructor
public class MangaWorkMerge implements WorkMergeHook {

    private final JdbcTemplate jdbc;

    @Override
    public void afterMove(UUID keptId, UUID absorbedId, Map<UUID, UUID> sameVolumes) {
        Map<UUID, UUID> renamed = new HashMap<>(sameVolumes);
        renamed.put(absorbedId, keptId);
        jdbc.query("""
                SELECT DISTINCT ON (a.id) a.id AS absorbed, k.id AS kept FROM manga_edition a
                JOIN manga_edition k ON lower(trim(k.edition_name)) = lower(trim(a.edition_name))
                WHERE a.entity_id = ? AND k.entity_id = ? ORDER BY a.id, k.created_at""",
                row -> {
                    renamed.put(row.getObject("absorbed", UUID.class), row.getObject("kept", UUID.class));
                    sameEdition(row.getObject("absorbed", UUID.class), row.getObject("kept", UUID.class));
                }, absorbedId, keptId);
        jdbc.update("UPDATE manga_edition SET entity_id = ? WHERE entity_id = ?", keptId, absorbedId);
        // Left on the title of the absorbed work, a new work of that name would find them (see MangaEditionLinker).
        jdbc.update("""
                UPDATE manga_edition m SET series_title = e.title FROM entity e
                WHERE m.entity_id = ? AND e.id = m.entity_id AND m.series_title <> e.title
                  AND NOT EXISTS (SELECT 1 FROM manga_edition o WHERE o.id <> m.id
                                  AND lower(o.series_title) = lower(e.title) AND lower(o.edition_name) = lower(m.edition_name))
                  AND NOT EXISTS (SELECT 1 FROM manga_edition o WHERE o.id < m.id AND o.entity_id = m.entity_id
                                  AND lower(o.edition_name) = lower(m.edition_name))""", keptId);

        // The analyses are stored as JSON: their links would lead to a page that is gone.
        renamed.forEach((from, to) -> jdbc.update("""
                UPDATE purchase_analysis SET result_payload = replace(result_payload::text, ?, ?)::jsonb
                WHERE result_payload::text LIKE ?""", from.toString(), to.toString(), "%" + from + "%"));
    }

    private void sameEdition(UUID absorbed, UUID kept) {
        jdbc.update("UPDATE variant SET manga_edition_id = ? WHERE manga_edition_id = ?", kept, absorbed);
        jdbc.update("UPDATE market_price_observation SET manga_edition_id = ? WHERE manga_edition_id = ?", kept, absorbed);
        jdbc.update("""
                UPDATE manga_edition k SET
                    publisher = coalesce(k.publisher, a.publisher),
                    retail_price_new_per_volume = coalesce(k.retail_price_new_per_volume, a.retail_price_new_per_volume),
                    edition_tier = CASE WHEN k.edition_tier = 'OTHER' THEN a.edition_tier ELSE k.edition_tier END,
                    out_of_print = k.out_of_print OR a.out_of_print,
                    better_edition_announced = k.better_edition_announced OR a.better_edition_announced,
                    better_edition_note = coalesce(k.better_edition_note, a.better_edition_note)
                FROM manga_edition a WHERE k.id = ? AND a.id = ?""", kept, absorbed);
        // A total typed by hand beats the one a source gave.
        jdbc.update("""
                UPDATE manga_edition k SET total_volumes = a.total_volumes, total_source = a.total_source,
                                           french_run_finished = a.french_run_finished
                FROM manga_edition a
                WHERE k.id = ? AND a.id = ? AND a.total_volumes IS NOT NULL
                  AND (k.total_volumes IS NULL OR (a.total_source = 'MANUAL' AND k.total_source = 'PROVIDER'))""",
                kept, absorbed);
        jdbc.update("DELETE FROM manga_edition WHERE id = ?", absorbed);
    }
}
