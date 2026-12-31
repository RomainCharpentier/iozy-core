package com.iozycore.integration;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;

import java.util.List;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * A uniqueness rule on a private table must name the owner.
 *
 * <p>The catalogue is shared and everything else is private. A unique key on a
 * private table that forgets {@code owner_id} counts for all accounts at once:
 * what one account did blocks the others, or is written over by them. This
 * happened to the wishes and to the general rank, whose keys were written
 * when there was one account (fixed in V50). The read filter ({@code @TenantId})
 * does not see this kind of mistake: nothing leaks, something is refused.
 *
 * <p>This test reads the real schema after all migrations, so it also guards
 * the tables that do not exist yet.
 */
class UniqueKeysNameTheOwnerTest extends PostgresIntegrationTest {

    /** Column lists that are unique for the whole installation by nature. */
    private static final Set<String> GLOBAL_BY_NATURE = Set.of(
            // The id of the row.
            "id",
            // A secret link: it must lead to one owner, so it is unique for all.
            "token", "token_hash");

    /** Keys that do not name the owner, and why this is right. */
    private static final Set<String> KNOWN_EXCEPTIONS = Set.of(
            // A work once per list. The list already belongs to one owner.
            "tier_list_item_tier_list_id_entity_id_key",
            // A browser follows one account at a time: signed in to another one, it follows that one.
            "release_reminder_pkey");

    @Autowired
    private JdbcTemplate jdbc;

    private record UniqueKey(String table, String name, String columns) {
        boolean namesTheOwner() {
            return List.of(columns.split(",")).contains("owner_id");
        }
    }

    @Test
    void every_unique_key_of_a_private_table_names_the_owner() {
        List<UniqueKey> keys = jdbc.query("""
                SELECT t.relname AS table_name, i.relname AS index_name,
                       string_agg(a.attname, ',' ORDER BY k.ord) AS columns
                FROM pg_index x
                JOIN pg_class t ON t.oid = x.indrelid
                JOIN pg_class i ON i.oid = x.indexrelid
                JOIN pg_namespace n ON n.oid = t.relnamespace
                JOIN unnest(x.indkey) WITH ORDINALITY AS k(attnum, ord) ON true
                JOIN pg_attribute a ON a.attrelid = t.oid AND a.attnum = k.attnum
                WHERE n.nspname = 'public'
                  AND x.indisunique
                  AND EXISTS (SELECT 1 FROM pg_attribute o
                              WHERE o.attrelid = t.oid AND o.attname = 'owner_id' AND NOT o.attisdropped)
                GROUP BY t.relname, i.relname
                ORDER BY t.relname, i.relname
                """,
                (row, n) -> new UniqueKey(row.getString("table_name"), row.getString("index_name"),
                        row.getString("columns")));

        // The query must see the schema: an empty list would make the test pass for nothing.
        assertThat(keys).extracting(UniqueKey::name)
                .contains("wishlist_entry_unique_tome", "entity_rank_one_per_work");

        assertThat(keys)
                .filteredOn(key -> !key.namesTheOwner())
                .filteredOn(key -> !GLOBAL_BY_NATURE.contains(key.columns()))
                .filteredOn(key -> !KNOWN_EXCEPTIONS.contains(key.name()))
                .as("unique keys of a private table that do not name owner_id: "
                        + "add owner_id to the key, or list the key here and say why")
                .isEmpty();
    }
}
