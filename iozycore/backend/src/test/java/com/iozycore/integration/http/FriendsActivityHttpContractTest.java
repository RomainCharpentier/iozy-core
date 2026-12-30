package com.iozycore.integration.http;

import tools.jackson.databind.JsonNode;
import com.iozycore.core.application.auth.AppUserDetailsService;
import com.iozycore.core.domain.catalog.Entity;
import com.iozycore.core.domain.catalog.EntityRepository;
import com.iozycore.core.domain.catalog.EntityTypeFixtures;
import com.iozycore.core.domain.share.Friendships;
import com.iozycore.core.domain.user.AppUser;
import com.iozycore.core.domain.user.AppUserRepository;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * <b>The wall: what my friends added, rated or finished.</b>
 *
 * <p>It reads the private tables of other accounts in native SQL: no filter
 * protects it but its own. So the first rule tested is who is NOT on it.
 */
class FriendsActivityHttpContractTest extends HttpContractTestBase {

    private static final UUID ME = IDENTITE_DE_TEST.id();

    @Autowired private AppUserRepository accounts;
    @Autowired private EntityManager entityManager;
    @Autowired private EntityRepository entities;
    @Autowired private Friendships friendships;
    @Autowired private JdbcTemplate jdbc;

    private AppUserDetailsService.Principal account(String prefix) {
        String pseudo = prefix + UUID.randomUUID().toString().substring(0, 6);
        AppUser saved = accounts.save(AppUser.nouveau(pseudo + "@example.com", "hash", pseudo));
        entityManager.flush();
        return AppUserDetailsService.Principal.of(saved);
    }

    private AppUserDetailsService.Principal friend(String prefix) {
        AppUserDetailsService.Principal friend = account(prefix);
        friendships.request(friend.id(), ME);
        friendships.accept(friend.id(), ME);
        return friend;
    }

    private UUID work(String title) {
        UUID id = entities.save(Entity.create(EntityTypeFixtures.MANGA.id(), title)).id();
        entityManager.flush();
        return id;
    }

    private UUID volume(UUID work) {
        UUID id = UUID.randomUUID();
        jdbc.update("INSERT INTO variant (id, entity_id, label, attributes) VALUES (?, ?, 'Tome 3', '{\"volumeNumber\": 3}'::jsonb)", id, work);
        return id;
    }

    private void owns(UUID owner, UUID work, int daysAgo) {
        jdbc.update("INSERT INTO ownership (id, entity_id, owner_id, condition, status, acquired_at, created_at, purchase_price) "
                        + "VALUES (?, ?, ?, 'NEW', 'OWNED', '2001-01-01', now() - make_interval(days => ?), 42)",
                UUID.randomUUID(), work, owner, daysAgo);
    }

    private void lived(UUID owner, UUID work, UUID variant, String type, Integer rating, int daysAgo) {
        jdbc.update("INSERT INTO experience (id, entity_id, variant_id, owner_id, experience_type, occurred_at, rating, comment) "
                        + "VALUES (?, ?, ?, ?, ?, ?, ?, 'just for me')",
                UUID.randomUUID(), work, variant, owner, type, LocalDate.now().minusDays(daysAgo), rating);
    }

    private void shares(AppUserDetailsService.Principal who, boolean shared) throws Exception {
        mockMvc.perform(put("/api/share/profile/activity").with(user(who))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"shared\":" + shared + "}"))
                .andExpect(status().isOk());
    }

    private String wall() throws Exception {
        return wallOf(IDENTITE_DE_TEST);
    }

    private String wallOf(AppUserDetailsService.Principal reader) throws Exception {
        return mockMvc.perform(get("/api/friends/activity").with(user(reader))).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
    }

    /** "title kind rating", in the order of the wall. */
    private List<String> lines() throws Exception {
        return linesOf(IDENTITE_DE_TEST);
    }

    private List<String> linesOf(AppUserDetailsService.Principal reader) throws Exception {
        List<String> lines = new ArrayList<>();
        for (JsonNode item : objectMapper.readTree(wallOf(reader))) {
            lines.add(item.get("title").asString() + " " + item.get("kind").asString()
                    + (item.get("rating").isNull() ? "" : " " + item.get("rating").asInt()));
        }
        return lines;
    }

    @Test
    void a_news_names_the_category_of_its_work() throws Exception {
        AppUserDetailsService.Principal lea = friend("lea");
        shares(lea, true);
        owns(lea.id(), work("Pluto"), 1);

        assertThat(objectMapper.readTree(wall()).get(0).get("entityTypeId").asString())
                .isEqualTo(EntityTypeFixtures.MANGA.id().toString());
    }

    @Test
    void a_friend_is_on_the_wall_only_while_sharing_and_a_stranger_never() throws Exception {
        AppUserDetailsService.Principal lea = friend("lea");
        AppUserDetailsService.Principal stranger = account("max");
        AppUserDetailsService.Principal waiting = account("noe");
        friendships.request(waiting.id(), ME);
        owns(ME, work("Mine"), 1);
        owns(lea.id(), work("Hers"), 0);
        owns(stranger.id(), work("Stranger"), 0);
        owns(waiting.id(), work("Waiting"), 0);
        shares(stranger, true);
        shares(waiting, true);

        // Off by default, for everyone: being friends is not enough.
        assertThat(lines()).isEmpty();

        shares(lea, true);
        JsonNode wall = objectMapper.readTree(wall());
        assertThat(lines()).containsExactly("Hers ADDED");
        assertThat(wall.get(0).get("who").get("pseudo").asString()).isEqualTo(lea.pseudo());

        shares(lea, false);
        assertThat(lines()).isEmpty();

        shares(lea, true);
        friendships.remove(ME, lea.id());
        assertThat(lines()).isEmpty();
    }

    @Test
    void the_switch_is_off_until_its_owner_turns_it_on() throws Exception {
        assertThat(sharing()).isFalse();
        shares(IDENTITE_DE_TEST, true);
        shares(IDENTITE_DE_TEST, true);
        assertThat(sharing()).isTrue();
        shares(IDENTITE_DE_TEST, false);
        assertThat(sharing()).isFalse();
    }

    private boolean sharing() throws Exception {
        return objectMapper.readTree(mockMvc.perform(get("/api/share/profile/activity")).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString()).get("shared").asBoolean();
    }

    @Test
    void neither_a_price_nor_a_private_comment_leaves_the_account() throws Exception {
        AppUserDetailsService.Principal lea = friend("lea");
        shares(lea, true);
        UUID work = work("Pluto");
        owns(lea.id(), work, 0);
        lived(lea.id(), work, null, "READ", 9, 0);

        assertThat(lines()).containsExactly("Pluto FINISHED 9");
        assertThat(objectMapper.readTree(wall()).get(0).propertyNames()).containsExactlyInAnyOrder(
                "who", "entityId", "entityTypeId", "title", "coverImageUrl", "kind", "rating", "comment", "day");
        assertThat(objectMapper.readTree(wall()).get(0).get("comment").isNull()).isTrue();
        assertThat(wall()).doesNotContain("just for me");
    }

    @Test
    void one_line_per_work_the_latest_news_and_the_strongest_of_a_day() throws Exception {
        AppUserDetailsService.Principal lea = friend("lea");
        shares(lea, true);
        UUID monster = work("Monster");
        owns(lea.id(), monster, 0);
        owns(lea.id(), monster, 0);
        lived(lea.id(), monster, null, "READ", 10, 3);
        UUID hades = work("Hades");
        owns(lea.id(), hades, 1);
        lived(lea.id(), hades, null, "FINISHED", null, 1);
        UUID azul = work("Azul");
        lived(lea.id(), azul, null, "PLAYED", 7, 2);
        // Says nothing to anyone: just started, whatever the slider said.
        lived(lea.id(), work("Started"), null, "IN_PROGRESS", 7, 0);
        lived(lea.id(), work("Dropped"), null, "ABANDONED", null, 0);
        // One volume is not the series.
        UUID onePiece = work("One Piece");
        lived(lea.id(), onePiece, volume(onePiece), "READ", 4, 0);
        // A date typed wrong would stay at the top for years.
        lived(lea.id(), work("Tomorrow"), null, "READ", 9, -400);

        assertThat(lines()).containsExactly("Monster ADDED", "Hades FINISHED", "Azul RATED 7");
    }

    @Test
    void a_big_import_leaves_places_to_the_others_and_the_full_list_shows_it_all() throws Exception {
        AppUserDetailsService.Principal lea = friend("lea");
        AppUserDetailsService.Principal sam = friend("sam");
        shares(lea, true);
        shares(sam, true);
        for (int i = 0; i < 30; i++) owns(lea.id(), work("Import " + i), 0);
        owns(sam.id(), work("His"), 5);

        assertThat(lines()).hasSize(5).last().isEqualTo("His ADDED");
        mockMvc.perform(get("/api/friends/activity").param("all", "true"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(31));
    }

    private String record(UUID work, String rest) throws Exception {
        return objectMapper.readTree(mockMvc.perform(post("/api/experiences").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"entityId\":\"" + work + "\",\"experienceType\":\"READ\",\"occurredAt\":\"2026-01-02\"," + rest + "}"))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString()).get("id").asString();
    }

    private JsonNode rewrite(String id, String body) throws Exception {
        return objectMapper.readTree(mockMvc.perform(patch("/api/experiences/{id}", id)
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString());
    }

    private JsonNode commentsSeenBy(AppUserDetailsService.Principal reader, UUID work) throws Exception {
        entityManager.flush();
        return objectMapper.readTree(mockMvc.perform(get("/api/friends/comments").param("entityId", work.toString())
                        .with(user(reader))).andExpect(status().isOk()).andReturn().getResponse().getContentAsString());
    }

    @Test
    void a_comment_is_read_by_friends_only_once_opened_and_only_that_one() throws Exception {
        AppUserDetailsService.Principal lea = friend("lea");
        AppUserDetailsService.Principal stranger = account("max");
        AppUserDetailsService.Principal waiting = account("noe");
        friendships.request(waiting.id(), ME);
        UUID pluto = work("Pluto");
        String opened = record(pluto, "\"rating\":9,\"comment\":\"A masterpiece\",\"shared\":true");
        record(pluto, "\"rating\":2,\"comment\":\"Kept for me\"");

        JsonNode seen = commentsSeenBy(lea, pluto);
        assertThat(seen).hasSize(1);
        assertThat(seen.get(0).get("who").get("pseudo").asString()).isEqualTo(IDENTITE_DE_TEST.pseudo());
        assertThat(seen.get(0).get("comment").asString()).isEqualTo("A masterpiece");
        assertThat(seen.get(0).get("rating").asInt()).isEqualTo(9);
        // What the author ticked, and no more: neither the kind of experience nor its day.
        assertThat(seen.get(0).propertyNames()).containsExactlyInAnyOrder("who", "variantId", "rating", "comment");
        assertThat(commentsSeenBy(lea, work("Monster"))).isEmpty();
        assertThat(commentsSeenBy(stranger, pluto)).isEmpty();
        assertThat(commentsSeenBy(waiting, pluto)).isEmpty();
        // Mine are on the page already, with what edits them.
        assertThat(commentsSeenBy(IDENTITE_DE_TEST, pluto)).isEmpty();

        // An older client sends no "shared": the comment closes, it never opens by itself.
        assertThat(rewrite(opened, "{\"rating\":9,\"comment\":\"Changed\"}").get("shared").asBoolean()).isFalse();
        assertThat(commentsSeenBy(lea, pluto)).isEmpty();

        assertThat(rewrite(opened, "{\"rating\":9,\"comment\":\"Changed\",\"shared\":true}").get("shared").asBoolean()).isTrue();
        assertThat(commentsSeenBy(lea, pluto)).hasSize(1);
        friendships.remove(ME, lea.id());
        assertThat(commentsSeenBy(lea, pluto)).isEmpty();
    }

    @Test
    void nothing_is_opened_without_a_comment() throws Exception {
        AppUserDetailsService.Principal lea = friend("lea");
        UUID work = work("Akira");
        String id = record(work, "\"rating\":3,\"shared\":true");
        assertThat(commentsSeenBy(lea, work)).isEmpty();

        rewrite(id, "{\"rating\":3,\"comment\":\"Read it\",\"shared\":true}");
        assertThat(commentsSeenBy(lea, work)).hasSize(1);
        // The comment is erased: what opened it goes with it.
        assertThat(rewrite(id, "{\"rating\":3,\"comment\":\" \",\"shared\":true}").get("shared").asBoolean()).isFalse();
        assertThat(commentsSeenBy(lea, work)).isEmpty();
    }

    @Test
    void the_wall_carries_the_comments_their_author_opened_and_no_other() throws Exception {
        AppUserDetailsService.Principal lea = friend("lea");
        shares(IDENTITE_DE_TEST, true);
        record(work("Pluto"), "\"rating\":9,\"comment\":\"A masterpiece\",\"shared\":true");
        record(work("Monster"), "\"rating\":2,\"comment\":\"Kept for me\"");
        entityManager.flush();

        assertThat(wallOf(lea)).contains("Pluto", "A masterpiece", "Monster").doesNotContain("Kept for me");
    }

    @Test
    void an_open_comment_reaches_the_wall_without_a_rating_and_before_one_of_the_same_day() throws Exception {
        AppUserDetailsService.Principal lea = friend("lea");
        shares(IDENTITE_DE_TEST, true);
        UUID pluto = work("Pluto");
        record(pluto, "\"rating\":9");
        record(pluto, "\"comment\":\"A masterpiece\",\"shared\":true");
        entityManager.flush();
        // A board game is only played, never finished.
        jdbc.update("INSERT INTO experience (id, entity_id, owner_id, experience_type, occurred_at, comment, shared) "
                + "VALUES (?, ?, ?, 'PLAYED', ?, 'Nobody wants my clay', TRUE)", UUID.randomUUID(), work("Catan"), ME, LocalDate.now());

        assertThat(wallOf(lea)).contains("A masterpiece", "Nobody wants my clay");
        assertThat(linesOf(lea)).containsExactlyInAnyOrder("Catan RATED", "Pluto FINISHED");
    }
}
