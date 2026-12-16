package com.iozycore.integration.http;

import com.fasterxml.jackson.databind.JsonNode;
import com.iozycore.core.application.auth.AppUserDetailsService;
import com.iozycore.core.domain.catalog.Entity;
import com.iozycore.core.domain.catalog.EntityRepository;
import com.iozycore.core.domain.catalog.EntityTypeFixtures;
import com.iozycore.core.domain.catalog.Variant;
import com.iozycore.core.domain.share.Friendships;
import com.iozycore.core.domain.user.AppUser;
import com.iozycore.core.domain.user.AppUserRepository;
import com.iozycore.core.domain.wishlist.WishlistEntry;
import com.iozycore.core.domain.wishlist.WishlistEntryRepository;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;

import java.time.LocalDate;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * <b>The gifts: the friends know who gives what, the owner of the wishes never does.</b>
 * The test account wishes; lea and sam are its friends.
 */
class GiftsHttpContractTest extends HttpContractTestBase {

    private static final String ME = IDENTITE_DE_TEST.pseudo();

    @Autowired private AppUserRepository accounts;
    @Autowired private Friendships friendships;
    @Autowired private EntityManager entityManager;
    @Autowired private EntityRepository entities;
    @Autowired private WishlistEntryRepository wishes;

    private AppUserDetailsService.Principal lea;
    private AppUserDetailsService.Principal sam;
    private WishlistEntry game;

    @BeforeEach
    void aWishAndTwoFriends() {
        lea = account("lea");
        sam = account("sam");
        game = wishes.save(WishlistEntry.add(work("Jeu").id(), LocalDate.now()));
        entityManager.flush();
        for (AppUserDetailsService.Principal friend : new AppUserDetailsService.Principal[]{lea, sam}) {
            friendships.request(friend.id(), IDENTITE_DE_TEST.id());
            friendships.accept(friend.id(), IDENTITE_DE_TEST.id());
        }
    }

    private Entity work(String title) {
        return entities.save(Entity.create(EntityTypeFixtures.MANGA.id(), title + " " + UUID.randomUUID()));
    }

    private AppUserDetailsService.Principal account(String prefix) {
        String pseudo = prefix + UUID.randomUUID().toString().substring(0, 6);
        AppUser saved = accounts.save(AppUser.nouveau(pseudo + "@example.com", "hash", pseudo));
        entityManager.flush();
        return AppUserDetailsService.Principal.of(saved);
    }

    private JsonNode seenBy(AppUserDetailsService.Principal friend) throws Exception {
        return objectMapper.readTree(mockMvc.perform(get("/api/friends/{pseudo}/gifts", ME).with(user(friend)))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString());
    }

    private int give(AppUserDetailsService.Principal friend, UUID wish) throws Exception {
        return mockMvc.perform(put("/api/friends/{pseudo}/gifts/{wish}", ME, wish).with(user(friend)))
                .andReturn().getResponse().getStatus();
    }

    @Test
    void a_wish_is_given_by_one_friend_and_the_others_see_who() throws Exception {
        assertThat(seenBy(lea).get(0).get("giver").isNull()).isTrue();

        assertThat(give(lea, game.id())).isEqualTo(204);
        assertThat(give(lea, game.id())).as("twice changes nothing").isEqualTo(204);
        assertThat(give(sam, game.id())).isEqualTo(409);

        assertThat(seenBy(lea).get(0).get("mine").asBoolean()).isTrue();
        JsonNode forSam = seenBy(sam).get(0);
        assertThat(forSam.get("mine").asBoolean()).isFalse();
        assertThat(forSam.get("giver").get("pseudo").asText()).isEqualTo(lea.pseudo());

        // Only the giver takes it back.
        mockMvc.perform(delete("/api/friends/{pseudo}/gifts/{wish}", ME, game.id()).with(user(sam)))
                .andExpect(status().isNoContent());
        assertThat(give(sam, game.id())).isEqualTo(409);
        mockMvc.perform(delete("/api/friends/{pseudo}/gifts/{wish}", ME, game.id()).with(user(lea)))
                .andExpect(status().isNoContent());
        assertThat(give(sam, game.id())).isEqualTo(204);
    }

    @Test
    void the_owner_is_never_told() throws Exception {
        give(lea, game.id());

        mockMvc.perform(get("/api/friends/{pseudo}/gifts", ME)).andExpect(status().isNotFound());
        // Lea is on the list of friends of the page: what must be absent is the gift.
        for (String route : new String[]{"/api/wishlist", "/api/share/profile/space", "/api/public/profiles/" + ME}) {
            assertThat(mockMvc.perform(get(route)).andExpect(status().isOk())
                    .andReturn().getResponse().getContentAsString()).doesNotContain("giver", "mine", "wishId");
        }
    }

    @Test
    void someone_who_is_not_a_friend_gets_the_answer_of_an_unknown_account() throws Exception {
        AppUserDetailsService.Principal stranger = account("noa");
        friendships.request(stranger.id(), IDENTITE_DE_TEST.id());

        assertThat(give(stranger, game.id())).isEqualTo(404);
        mockMvc.perform(get("/api/friends/{pseudo}/gifts", ME).with(user(stranger))).andExpect(status().isNotFound());

        // A closed page hides its wishes from the friends too.
        mockMvc.perform(put("/api/share/profile").contentType(MediaType.APPLICATION_JSON).content("{\"open\":false}"))
                .andExpect(status().isOk());
        assertThat(give(lea, game.id())).isEqualTo(404);
    }

    @Test
    void the_volumes_are_given_one_by_one_in_their_order() throws Exception {
        Entity series = work("Série");
        Variant ten = series.addVariant("Tome 10", Map.of());
        Variant two = series.addVariant("Tome 2", Map.of());
        entities.save(series);
        wishes.save(WishlistEntry.addVariant(series.id(), ten.id(), LocalDate.now()));
        WishlistEntry second = wishes.save(WishlistEntry.addVariant(series.id(), two.id(), LocalDate.now()));
        entityManager.flush();
        assertThat(give(lea, second.id())).isEqualTo(204);

        StringBuilder read = new StringBuilder();
        for (JsonNode gift : seenBy(sam)) {
            if (gift.get("entityId").asText().equals(series.id().toString())) {
                read.append(gift.get("label").asText()).append(gift.get("giver").isNull() ? " libre, " : " pris, ");
            }
        }
        assertThat(read.toString()).isEqualTo("Tome 2 pris, Tome 10 libre, ");
    }

    @Test
    void a_gift_goes_with_the_friendship_and_with_the_wish() throws Exception {
        give(lea, game.id());
        mockMvc.perform(delete("/api/friends/{pseudo}", ME).with(user(lea))).andExpect(status().isNoContent());
        assertThat(seenBy(sam).get(0).get("giver").isNull()).isTrue();

        give(sam, game.id());
        wishes.deleteById(game.id());
        entityManager.flush();
        assertThat(seenBy(sam)).isEmpty();
        assertThat(give(sam, game.id())).isEqualTo(404);
    }
}
