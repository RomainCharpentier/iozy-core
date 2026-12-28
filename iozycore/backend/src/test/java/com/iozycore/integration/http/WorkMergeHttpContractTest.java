package com.iozycore.integration.http;

import com.iozycore.core.domain.catalog.Entity;
import com.iozycore.core.domain.catalog.EntityRepository;
import com.iozycore.core.domain.catalog.EntityTypeFixtures;
import com.iozycore.core.domain.catalog.Variant;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.ResultActions;

import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasItem;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Two pages of one work become one: what every account hung on the second page must be on the first one after. */
class WorkMergeHttpContractTest extends HttpContractTestBase {

    private static final UUID ALICE = IDENTITE_DE_TEST.id();
    private static final UUID BOB = IDENTITE_ADMIN.id();

    @Autowired private EntityRepository catalogue;
    @Autowired private JdbcTemplate jdbc;
    @Autowired private EntityManager entityManager;

    private Entity kept;
    private Entity absorbed;

    @BeforeEach
    void twoPagesOfOneWork() {
        String title = "Doublon " + UUID.randomUUID();
        kept = Entity.create(EntityTypeFixtures.MANGA.id(), title);
        kept.mergeAttributes(Map.of("mangaka", "Urasawa"));
        kept.addVariant("Tome 1", Map.of("volumeNumber", 1));
        absorbed = Entity.create(EntityTypeFixtures.MANGA.id(), title + " VO");
        kept.mergeAttributes(Map.of("publisher", "Shueisha"));
        absorbed.mergeAttributes(Map.of("mangaka", "Naoki Urasawa", "titleEnglish", title));
        absorbed.saisirAttributs(Map.of("publisher", "Kana"));
        absorbed.addVariant("tome 1", Map.of("volumeNumber", 1, "coverImageUrl", "http://cover/1.jpg"));
        absorbed.addVariant("Tome 2", Map.of("volumeNumber", 2));
        catalogue.save(kept);
        catalogue.save(absorbed);
        entityManager.flush();
    }

    private UUID volume(Entity work, int number) {
        return work.variants().stream().filter(v -> v.label().equalsIgnoreCase("Tome " + number))
                .map(Variant::id).findFirst().orElseThrow();
    }

    private void own(UUID owner, Entity work, UUID volume) {
        jdbc.update("INSERT INTO ownership (id, entity_id, variant_id, condition, status, acquired_at, owner_id, created_at) "
                + "VALUES (gen_random_uuid(), ?, ?, 'NEW', 'OWNED', now(), ?, now())", work.id(), volume, owner);
    }

    private void want(UUID owner, Entity work, UUID volume) {
        jdbc.update("INSERT INTO wishlist_entry (id, entity_id, variant_id, added_at, owner_id) "
                + "VALUES (gen_random_uuid(), ?, ?, now(), ?)", work.id(), volume, owner);
    }

    private ResultActions merge(UUID keptId, UUID absorbedId) throws Exception {
        return mockMvc.perform(post("/api/admin/works/" + keptId + "/merge").with(user(IDENTITE_ADMIN))
                .contentType("application/json").content("{\"absorbedId\":\"" + absorbedId + "\"}"));
    }

    private long count(String table, String where, Object... values) {
        return jdbc.queryForObject("SELECT count(*) FROM " + table + " WHERE " + where, Long.class, values);
    }

    @Test
    void copies_notes_and_volumes_of_every_account_move_to_the_kept_page() throws Exception {
        own(ALICE, kept, volume(kept, 1));
        own(BOB, absorbed, volume(absorbed, 1));
        own(BOB, absorbed, volume(absorbed, 2));
        jdbc.update("INSERT INTO experience (id, entity_id, experience_type, occurred_at, rating, owner_id, variant_id, shared) "
                + "VALUES (gen_random_uuid(), ?, 'READ', now(), 8, ?, ?, false)", absorbed.id(), ALICE, volume(absorbed, 1));
        UUID volumeTwo = volume(absorbed, 2);

        merge(kept.id(), absorbed.id()).andExpect(status().isNoContent());

        assertThat(count("entity", "id = ?", absorbed.id())).isZero();
        assertThat(count("ownership", "entity_id = ? AND owner_id = ?", kept.id(), BOB)).isEqualTo(2);
        assertThat(count("ownership", "variant_id = ?", volume(kept, 1))).isEqualTo(2);
        assertThat(count("experience", "entity_id = ? AND variant_id = ? AND owner_id = ?",
                kept.id(), volume(kept, 1), ALICE)).isEqualTo(1);

        Entity merged = catalogue.findById(kept.id()).orElseThrow();
        assertThat(merged.variants()).extracting(Variant::label).containsExactlyInAnyOrder("Tome 1", "Tome 2");
        assertThat(volume(merged, 2)).isEqualTo(volumeTwo);
        assertThat(merged.variants()).filteredOn(v -> v.label().equals("Tome 1"))
                .allSatisfy(v -> assertThat(v.attributes()).containsEntry("coverImageUrl", "http://cover/1.jpg"));
        assertThat(merged.attributes()).containsEntry("mangaka", "Urasawa").containsEntry("publisher", "Kana");
        assertThat(merged.champsSaisis()).containsExactly("publisher");
    }

    @Test
    void an_account_keeps_one_wish_one_rank_one_favorite_and_none_for_what_it_owns() throws Exception {
        want(ALICE, kept, null);
        want(ALICE, absorbed, null);
        want(BOB, absorbed, volume(absorbed, 1));
        own(BOB, kept, volume(kept, 1));
        want(BOB, absorbed, volume(absorbed, 2));
        for (Entity work : List.of(kept, absorbed)) {
            jdbc.update("INSERT INTO entity_rank (id, entity_id, owner_id, rank, ranked_at) VALUES (gen_random_uuid(), ?, ?, ?, now())",
                    work.id(), ALICE, work == kept ? "S" : "D");
            jdbc.update("INSERT INTO favorite_work (owner_id, entity_id, created_at) VALUES (?, ?, now())", ALICE, work.id());
        }
        jdbc.update("INSERT INTO followed_work (id, entity_id, owner_id, followed_at) VALUES (gen_random_uuid(), ?, ?, now())",
                absorbed.id(), ALICE);

        merge(kept.id(), absorbed.id()).andExpect(status().isNoContent());

        assertThat(count("wishlist_entry", "entity_id = ? AND owner_id = ?", kept.id(), ALICE)).isEqualTo(1);
        assertThat(jdbc.queryForList("SELECT variant_id FROM wishlist_entry WHERE entity_id = ? AND owner_id = ?",
                UUID.class, kept.id(), BOB)).containsExactly(volume(absorbed, 2));
        assertThat(jdbc.queryForList("SELECT rank FROM entity_rank WHERE entity_id = ?", String.class, kept.id()))
                .containsExactly("S");
        assertThat(count("favorite_work", "entity_id = ?", kept.id())).isEqualTo(1);
        assertThat(count("followed_work", "entity_id = ?", kept.id())).isZero();
    }

    @Test
    void the_remarks_of_both_pages_are_kept_each_for_its_author() throws Exception {
        for (Object[] row : new Object[][]{{kept, ALICE, "Un"}, {absorbed, ALICE, "Deux"}, {absorbed, BOB, "Trois"}}) {
            jdbc.update("INSERT INTO work_remark (entity_id, owner_id, body) VALUES (?, ?, ?)",
                    ((Entity) row[0]).id(), row[1], row[2]);
        }

        merge(kept.id(), absorbed.id()).andExpect(status().isNoContent());

        assertThat(jdbc.queryForList("SELECT body FROM work_remark WHERE entity_id = ? AND owner_id = ?", String.class,
                kept.id(), ALICE)).containsExactly("Un\n\nDeux");
        assertThat(count("work_remark", "entity_id = ? AND owner_id = ? AND body = 'Trois'", kept.id(), BOB)).isEqualTo(1);
    }

    /** The kept wish wins, but the friend who said "I give it" must not vanish with the other one. */
    @Test
    void a_gift_promised_on_the_other_page_stays_promised() throws Exception {
        want(ALICE, kept, null);
        want(ALICE, absorbed, null);
        jdbc.update("INSERT INTO gift_reservation (wish_id, giver_id) SELECT id, ? FROM wishlist_entry WHERE entity_id = ?",
                BOB, absorbed.id());

        merge(kept.id(), absorbed.id()).andExpect(status().isNoContent());

        assertThat(jdbc.queryForList("SELECT g.giver_id FROM gift_reservation g JOIN wishlist_entry w ON w.id = g.wish_id "
                + "WHERE w.entity_id = ?", UUID.class, kept.id())).containsExactly(BOB);
    }

    @Test
    void links_never_point_at_the_work_itself_nor_twice_at_the_same_one() throws Exception {
        Entity other = catalogue.save(Entity.create(EntityTypeFixtures.MANGA.id(), "Autre " + UUID.randomUUID()));
        entityManager.flush();
        for (UUID[] ends : new UUID[][]{{kept.id(), absorbed.id()}, {kept.id(), other.id()}, {absorbed.id(), other.id()},
                {other.id(), absorbed.id()}}) {
            jdbc.update("INSERT INTO relationship (id, source_entity_id, target_entity_id, relationship_type) "
                    + "VALUES (gen_random_uuid(), ?, ?, 'SEQUEL')", ends[0], ends[1]);
        }

        merge(kept.id(), absorbed.id()).andExpect(status().isNoContent());

        assertThat(count("relationship", "source_entity_id = ? AND target_entity_id = ?", kept.id(), other.id())).isEqualTo(1);
        assertThat(count("relationship", "source_entity_id = ? AND target_entity_id = ?", other.id(), kept.id())).isEqualTo(1);
        assertThat(count("relationship", "source_entity_id = ? OR target_entity_id = ?", kept.id(), kept.id())).isEqualTo(2);
    }

    @Test
    void two_editions_of_one_name_become_one_and_keep_every_recorded_price() throws Exception {
        UUID same = edition(kept, "Perfect", null);
        UUID gone = edition(absorbed, "perfect", 8);
        UUID moved = edition(absorbed, "Deluxe", 4);
        jdbc.update("UPDATE variant SET manga_edition_id = ? WHERE id = ?", gone, volume(absorbed, 2));
        jdbc.update("INSERT INTO market_price_observation (id, manga_edition_id, observed_price, platform, observed_at, origin, "
                + "created_at, owner_id) VALUES (gen_random_uuid(), ?, 5, 'VINTED', now(), 'MANUAL', now(), ?)", gone, BOB);

        merge(kept.id(), absorbed.id()).andExpect(status().isNoContent());

        assertThat(jdbc.queryForList("SELECT id FROM manga_edition WHERE entity_id = ?", UUID.class, kept.id()))
                .containsExactlyInAnyOrder(same, moved);
        assertThat(count("market_price_observation", "manga_edition_id = ?", same)).isEqualTo(1);
        // Left on its old title, it would go to a new work of that name.
        assertThat(jdbc.queryForObject("SELECT series_title FROM manga_edition WHERE id = ?", String.class, moved)).isEqualTo(kept.title());
        assertThat(count("variant", "manga_edition_id = ?", same)).isEqualTo(1);
        assertThat(jdbc.queryForObject("SELECT total_volumes FROM manga_edition WHERE id = ?", Integer.class, same)).isEqualTo(8);
    }

    @Test
    void a_past_purchase_analysis_leads_to_the_kept_page() throws Exception {
        UUID analysis = UUID.randomUUID();
        jdbc.update("INSERT INTO purchase_analysis (id, created_at, owner_id, result_payload) VALUES (?, now(), ?, ?::jsonb)",
                analysis, BOB, "{\"entityId\":\"" + absorbed.id() + "\",\"variantId\":\"" + volume(absorbed, 1) + "\"}");

        merge(kept.id(), absorbed.id()).andExpect(status().isNoContent());

        assertThat(count("purchase_analysis", "id = ? AND result_payload->>'entityId' = ? AND result_payload->>'variantId' = ?",
                analysis, kept.id().toString(), volume(kept, 1).toString())).isEqualTo(1);
    }

    @Test
    void two_expansions_of_one_label_stay_two_and_one_under_two_labels_becomes_one() throws Exception {
        Entity game = Entity.create(EntityTypeFixtures.BOARD_GAME.id(), "Jeu " + UUID.randomUUID());
        UUID promo = game.addVariant("Promo", Map.of("bggId", "500")).id();
        Entity twin = Entity.create(EntityTypeFixtures.BOARD_GAME.id(), "Jeu " + UUID.randomUUID());
        UUID otherPromo = twin.addVariant("Promo", Map.of("bggId", 501)).id();
        UUID samePromo = twin.addVariant("Carte promo", Map.of("bggId", 500)).id();
        catalogue.save(game);
        catalogue.save(twin);
        entityManager.flush();
        want(ALICE, twin, otherPromo);
        want(ALICE, twin, samePromo);
        jdbc.update("INSERT INTO work_element_exclusion (id, entity_id, owner_id, element_key, label, created_at) "
                + "VALUES (gen_random_uuid(), ?, ?, ?, 'Carte promo', now())", twin.id(), BOB, "variant-" + samePromo);

        merge(game.id(), twin.id()).andExpect(status().isNoContent());

        assertThat(jdbc.queryForList("SELECT variant_id FROM wishlist_entry WHERE entity_id = ?", UUID.class, game.id()))
                .containsExactlyInAnyOrder(promo, otherPromo);
        assertThat(count("work_element_exclusion", "entity_id = ? AND element_key = ?", game.id(), "variant-" + promo)).isEqualTo(1);
    }

    @Test
    void wanting_the_series_while_owning_a_volume_is_left_alone_and_an_unranked_line_takes_the_rank() throws Exception {
        want(ALICE, kept, null);
        own(ALICE, kept, volume(kept, 1));
        UUID list = UUID.randomUUID();
        jdbc.update("INSERT INTO tier_list (id, name, active_ranks, created_at, owner_id) VALUES (?, 'Seinen', 'S,A', now(), ?)", list, ALICE);
        jdbc.update("INSERT INTO tier_list_item (id, tier_list_id, entity_id, rank, added_at, owner_id) VALUES "
                + "(gen_random_uuid(), ?, ?, NULL, now(), ?), (gen_random_uuid(), ?, ?, 'S', now(), ?)",
                list, kept.id(), ALICE, list, absorbed.id(), ALICE);

        merge(kept.id(), absorbed.id()).andExpect(status().isNoContent());

        assertThat(count("wishlist_entry", "entity_id = ? AND variant_id IS NULL", kept.id())).isEqualTo(1);
        assertThat(jdbc.queryForList("SELECT rank FROM tier_list_item WHERE tier_list_id = ?", String.class, list))
                .containsExactly("S");
    }

    @Test
    void what_was_typed_on_a_page_still_to_check_never_beats_the_kept_page() throws Exception {
        kept.mergeAttributes(Map.of("releaseDate", "1994-12"));
        absorbed.saisirAttributs(Map.of("releaseDate", "2094-01", "publisher", "Kana"));
        catalogue.save(kept);
        catalogue.save(absorbed);
        entityManager.flush();
        jdbc.update("INSERT INTO work_review (entity_id, created_at) VALUES (?, now())", absorbed.id());
        Object publisher = kept.attributes().get("publisher");

        merge(kept.id(), absorbed.id()).andExpect(status().isNoContent());

        Entity merged = catalogue.findById(kept.id()).orElseThrow();
        assertThat(merged.attributes()).containsEntry("releaseDate", "1994-12").containsEntry("publisher", publisher);
        assertThat(merged.champsSaisis()).doesNotContain("releaseDate");
    }

    private UUID edition(Entity work, String name, Integer total) {
        UUID id = UUID.randomUUID();
        jdbc.update("INSERT INTO manga_edition (id, series_title, edition_name, edition_tier, total_volumes, total_source, "
                + "out_of_print, better_edition_announced, language_code, created_at, updated_at, entity_id, french_run_finished) "
                + "VALUES (?, ?, ?, 'OTHER', ?, ?, false, false, 'fr', now(), now(), ?, false)",
                id, work.title(), name, total, total == null ? null : "MANUAL", work.id());
        return id;
    }

    @Test
    void the_pair_is_suggested_and_the_page_that_holds_the_most_is_the_one_to_keep() throws Exception {
        own(ALICE, absorbed, null);

        mockMvc.perform(get("/api/admin/works/duplicates").with(user(IDENTITE_ADMIN)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.absorbed.id == '" + kept.id() + "')].kept.id", hasItem(absorbed.id().toString())))
                .andExpect(jsonPath("$[?(@.absorbed.id == '" + kept.id() + "')].kept.ownerships", hasItem(1)));
    }

    @Test
    void refuses_another_category_the_same_work_an_unknown_one_and_a_simple_account() throws Exception {
        Entity game = catalogue.save(Entity.create(EntityTypeFixtures.BOARD_GAME.id(), "Jeu " + UUID.randomUUID()));
        entityManager.flush();

        merge(kept.id(), game.id()).andExpect(status().isConflict());
        merge(kept.id(), kept.id()).andExpect(status().isBadRequest());
        merge(kept.id(), UUID.randomUUID()).andExpect(status().isNotFound());
        mockMvc.perform(post("/api/admin/works/" + kept.id() + "/merge").contentType("application/json")
                .content("{\"absorbedId\":\"" + absorbed.id() + "\"}")).andExpect(status().isForbidden());
        assertThat(count("entity", "id IN (?, ?)", kept.id(), absorbed.id())).isEqualTo(2);
    }

    /** Some of these keys are ON DELETE CASCADE: a table forgotten by the merge would lose its rows without a word. */
    @Test
    void every_table_that_points_at_a_work_a_volume_or_an_edition_is_known_by_the_merge() {
        assertThat(jdbc.queryForList("""
                SELECT c.conrelid::regclass || '.' || a.attname FROM pg_constraint c
                JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = ANY (c.conkey)
                WHERE c.contype = 'f'
                  AND c.confrelid IN ('entity'::regclass, 'variant'::regclass, 'manga_edition'::regclass)""", String.class))
                .as("a new table must be moved by JdbcWorkMergeStore or MangaWorkMerge, then added here")
                .containsExactlyInAnyOrder("variant.entity_id", "ownership.entity_id", "experience.entity_id",
                        "wishlist_entry.entity_id", "followed_work.entity_id", "followed_edition.entity_id",
                        "work_collector_status.entity_id", "work_element_exclusion.entity_id", "work_remark.entity_id", "entity_rank.entity_id",
                        "favorite_work.entity_id", "share_pin.entity_id", "tier_list_item.entity_id", "entity_tag.entity_id",
                        "relationship.source_entity_id", "relationship.target_entity_id", "manga_edition.entity_id",
                        "ownership.variant_id", "experience.variant_id", "wishlist_entry.variant_id",
                        "learned_barcode.entity_id", "learned_barcode.variant_id",
                        "variant.manga_edition_id", "market_price_observation.manga_edition_id",
                        // Goes away with the absorbed page: the kept one has its own state.
                        "work_review.entity_id");
    }
}
