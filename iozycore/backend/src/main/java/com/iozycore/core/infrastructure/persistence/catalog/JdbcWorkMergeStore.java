package com.iozycore.core.infrastructure.persistence.catalog;

import com.iozycore.core.application.merge.WorkMergeStore;
import jakarta.persistence.EntityManager;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * The move, in direct SQL: it crosses the wall between accounts on purpose, and
 * shows nothing of what it moves. {@code owner_id} never changes.
 *
 * <p>The list of tables is written by hand. {@code WorkMergeHttpContractTest} reads the
 * foreign keys of the real schema and fails when a new table is missing here:
 * some of them are ON DELETE CASCADE, and their rows would vanish without a word.
 */
@Repository
@RequiredArgsConstructor
public class JdbcWorkMergeStore implements WorkMergeStore {

    /** The tables where a work appears once per key: the row of the kept work wins. */
    private static final Map<String, List<String>> ONE_PER = Map.ofEntries(
            Map.entry("wishlist_entry", List.of("owner_id", "variant_id")),
            Map.entry("followed_work", List.of("owner_id")),
            Map.entry("followed_edition", List.of("owner_id")),
            Map.entry("work_collector_status", List.of("owner_id")),
            Map.entry("work_element_exclusion", List.of("owner_id", "element_key")),
            Map.entry("entity_rank", List.of("owner_id")),
            Map.entry("favorite_work", List.of("owner_id")),
            Map.entry("share_pin", List.of("owner_id")),
            Map.entry("tier_list_item", List.of("tier_list_id")),
            Map.entry("entity_tag", List.of("tag_id")),
            Map.entry("work_remark", List.of("owner_id")));

    private final JdbcTemplate jdbc;
    private final EntityManager entityManager;

    @Override
    public void lock(UUID keptId, UUID absorbedId) {
        // In the order of the ids: two merges of one pair at once wait for each other, never forever.
        jdbc.queryForList("SELECT id FROM entity WHERE id IN (?, ?) ORDER BY id FOR UPDATE", keptId, absorbedId);
    }

    @Override
    public void move(UUID keptId, UUID absorbedId, Map<UUID, UUID> sameVolumes) {
        entityManager.flush();
        sameVolumes.forEach((from, to) -> {
            for (String table : List.of("ownership", "experience", "wishlist_entry", "learned_barcode")) {
                jdbc.update("UPDATE " + table + " SET variant_id = ? WHERE variant_id = ?", to, from);
            }
            // "Not this one" names the volume inside a text key, which no foreign key shows.
            jdbc.update("UPDATE work_element_exclusion SET element_key = replace(element_key, ?, ?) WHERE element_key LIKE ?",
                    from.toString(), to.toString(), "%" + from + "%");
            jdbc.update("""
                    UPDATE variant k SET attributes = a.attributes || jsonb_strip_nulls(k.attributes),
                                         manga_edition_id = coalesce(k.manga_edition_id, a.manga_edition_id)
                    FROM variant a WHERE k.id = ? AND a.id = ?""", to, from);
            jdbc.update("DELETE FROM variant WHERE id = ?", from);
        });
        for (String table : List.of("variant", "ownership", "experience", "learned_barcode")) {
            jdbc.update("UPDATE " + table + " SET entity_id = ? WHERE entity_id = ?", keptId, absorbedId);
        }
        // In the list but not ranked yet: the rank given on the other page is the only one there is.
        jdbc.update("""
                UPDATE tier_list_item k SET rank = a.rank FROM tier_list_item a
                WHERE k.entity_id = ? AND a.entity_id = ? AND a.tier_list_id = k.tier_list_id AND k.rank IS NULL""",
                keptId, absorbedId);
        // A remark is typed by hand: the two texts of one account become one.
        jdbc.update("""
                UPDATE work_remark k SET body = k.body || E'\\n\\n' || a.body FROM work_remark a
                WHERE k.entity_id = ? AND a.entity_id = ? AND a.owner_id = k.owner_id AND a.body <> k.body""",
                keptId, absorbedId);
        // Of two wishes for one thing, the kept page's stays: the gift a friend promised on the other one follows.
        jdbc.update("""
                UPDATE gift_reservation g SET wish_id = k.id FROM wishlist_entry a, wishlist_entry k
                WHERE g.wish_id = a.id AND a.entity_id = ? AND k.entity_id = ? AND a.owner_id = k.owner_id
                  AND a.variant_id IS NOT DISTINCT FROM k.variant_id
                  AND NOT EXISTS (SELECT 1 FROM gift_reservation other WHERE other.wish_id = k.id)""", absorbedId, keptId);
        ONE_PER.forEach((table, keys) -> {
            StringBuilder same = new StringBuilder();
            keys.forEach(key -> same.append(" AND a.").append(key).append(" IS NOT DISTINCT FROM k.").append(key));
            jdbc.update("DELETE FROM " + table + " a USING " + table + " k WHERE a.entity_id = ? AND k.entity_id = ?" + same,
                    absorbedId, keptId);
            jdbc.update("UPDATE " + table + " SET entity_id = ? WHERE entity_id = ?", keptId, absorbedId);
        });
        oneStateAtATime(keptId);
        moveLinks(keptId, absorbedId);
        // What the kept work does not say is taken from the other one, and what someone typed beats what a source
        // said - not on a page still to check: nobody has confirmed what was typed there.
        jdbc.update("""
                UPDATE entity k SET
                    manual_attribute_keys = k.manual_attribute_keys || coalesce(
                        (SELECT jsonb_agg(key) FROM jsonb_array_elements_text(a.manual_attribute_keys) key
                         WHERE NOT jsonb_exists(k.manual_attribute_keys, key)
                           AND (NOT jsonb_exists(jsonb_strip_nulls(k.attributes), key)
                                OR NOT EXISTS (SELECT 1 FROM work_review r WHERE r.entity_id = a.id))), '[]'::jsonb),
                    attributes = a.attributes || jsonb_strip_nulls(k.attributes) || coalesce(
                        (SELECT jsonb_object_agg(typed.key, typed.value) FROM jsonb_each(a.attributes) typed
                         WHERE jsonb_exists(a.manual_attribute_keys, typed.key)
                           AND NOT jsonb_exists(k.manual_attribute_keys, typed.key)
                           AND NOT EXISTS (SELECT 1 FROM work_review r WHERE r.entity_id = a.id)), '{}'::jsonb)
                FROM entity a WHERE k.id = ? AND a.id = ?""", keptId, absorbedId);
        entityManager.clear();
    }

    /**
     * What the merge can break: nobody wants the very thing they own, nor follows a work they own or want
     * as a whole. Wanting the series and owning one volume is a normal state, and stays.
     */
    private void oneStateAtATime(UUID keptId) {
        jdbc.update("""
                DELETE FROM wishlist_entry w WHERE w.entity_id = ? AND EXISTS (
                    SELECT 1 FROM ownership o
                    WHERE o.entity_id = w.entity_id AND o.owner_id = w.owner_id AND o.status = 'OWNED'
                      AND o.variant_id IS NOT DISTINCT FROM w.variant_id)""", keptId);
        jdbc.update("""
                DELETE FROM followed_work f WHERE f.entity_id = ? AND (
                    EXISTS (SELECT 1 FROM wishlist_entry w WHERE w.entity_id = f.entity_id
                            AND w.owner_id = f.owner_id AND w.variant_id IS NULL)
                    OR EXISTS (SELECT 1 FROM ownership o WHERE o.entity_id = f.entity_id
                               AND o.owner_id = f.owner_id AND o.variant_id IS NULL AND o.status = 'OWNED'))""", keptId);
    }

    private void moveLinks(UUID keptId, UUID absorbedId) {
        // A link between the two would point at itself.
        jdbc.update("""
                DELETE FROM relationship WHERE (source_entity_id = ? AND target_entity_id = ?)
                                            OR (source_entity_id = ? AND target_entity_id = ?)""",
                keptId, absorbedId, absorbedId, keptId);
        for (String[] ends : new String[][]{{"source_entity_id", "target_entity_id"}, {"target_entity_id", "source_entity_id"}}) {
            jdbc.update("DELETE FROM relationship a USING relationship k WHERE a." + ends[0] + " = ? AND k." + ends[0]
                    + " = ? AND a." + ends[1] + " = k." + ends[1] + " AND a.relationship_type = k.relationship_type",
                    absorbedId, keptId);
            jdbc.update("UPDATE relationship SET " + ends[0] + " = ? WHERE " + ends[0] + " = ?", keptId, absorbedId);
        }
    }

    @Override
    public void deleteAbsorbed(UUID absorbedId) {
        jdbc.update("DELETE FROM entity WHERE id = ?", absorbedId);
    }
}
