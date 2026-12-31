package com.iozycore.integration.http;

import tools.jackson.databind.JsonNode;
import com.iozycore.core.application.auth.AppUserDetailsService;
import com.iozycore.core.domain.catalog.Entity;
import com.iozycore.core.domain.catalog.EntityRepository;
import com.iozycore.core.domain.catalog.EntityTypeFixtures;
import com.iozycore.core.domain.share.FavoriteWorks;
import com.iozycore.core.domain.user.AppUser;
import com.iozycore.core.domain.user.AppUserRepository;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * <b>Friends: one asks, the other accepts, and only then do they show.</b>
 *
 * <p>The rules that break in silence: a request shown as a friendship before
 * the answer, a friend seen on one side only, and a closed page listed to the
 * visitors of an open one.
 */
class FriendsHttpContractTest extends HttpContractTestBase {

    @Autowired private AppUserRepository accounts;
    @Autowired private EntityManager entityManager;
    @Autowired private EntityRepository entities;
    @Autowired private FavoriteWorks favorites;

    private AppUserDetailsService.Principal account(String prefix) {
        String pseudo = prefix + UUID.randomUUID().toString().substring(0, 6);
        AppUser saved = accounts.save(AppUser.nouveau(pseudo + "@example.com", "hash", pseudo));
        return AppUserDetailsService.Principal.of(saved);
    }

    private JsonNode read(MockHttpServletRequestBuilder request) throws Exception {
        return objectMapper.readTree(mockMvc.perform(request).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString());
    }

    private static String pseudos(JsonNode list) {
        StringBuilder all = new StringBuilder();
        list.forEach(friend -> all.append(friend.get("pseudo").asString()).append(' '));
        return all.toString().trim();
    }

    @Test
    void a_request_waits_for_the_answer_then_both_see_each_other_until_one_removes_the_other() throws Exception {
        AppUserDetailsService.Principal lea = account("lea");
        wishes(lea);

        mockMvc.perform(put("/api/friends/{pseudo}", lea.pseudo())).andExpect(status().isNoContent());

        JsonNode mine = read(get("/api/friends"));
        assertThat(pseudos(mine.get("sent"))).isEqualTo(lea.pseudo());
        assertThat(mine.get("friends")).isEmpty();
        JsonNode hers = read(get("/api/friends").with(user(lea)));
        assertThat(pseudos(hers.get("received"))).isEqualTo(IDENTITE_DE_TEST.pseudo());
        assertThat(read(get("/api/share/profile/space")).get("friends")).isEmpty();

        // She accepts by asking back.
        mockMvc.perform(put("/api/friends/{pseudo}", IDENTITE_DE_TEST.pseudo()).with(user(lea)))
                .andExpect(status().isNoContent());

        mine = read(get("/api/friends"));
        assertThat(pseudos(mine.get("friends"))).isEqualTo(lea.pseudo());
        assertThat(mine.get("sent")).isEmpty();
        assertThat(pseudos(read(get("/api/friends").with(user(lea))).get("friends"))).isEqualTo(IDENTITE_DE_TEST.pseudo());
        JsonNode onPage = read(get("/api/share/profile/space")).get("friends");
        assertThat(pseudos(onPage)).isEqualTo(lea.pseudo());
        assertThat(onPage.get(0).has("avatarVersion")).isTrue();

        // Removed by either: gone on both sides.
        mockMvc.perform(delete("/api/friends/{pseudo}", IDENTITE_DE_TEST.pseudo()).with(user(lea)))
                .andExpect(status().isNoContent());
        assertThat(read(get("/api/friends")).get("friends")).isEmpty();
        assertThat(read(get("/api/share/profile/space")).get("friends")).isEmpty();
    }

    @Test
    void a_friend_with_nothing_yet_shows_on_both_sides_but_not_to_visitors() throws Exception {
        AppUserDetailsService.Principal neuf = account("neuf");
        mockMvc.perform(put("/api/friends/{pseudo}", neuf.pseudo())).andExpect(status().isNoContent());
        mockMvc.perform(put("/api/friends/{pseudo}", IDENTITE_DE_TEST.pseudo()).with(user(neuf)))
                .andExpect(status().isNoContent());

        assertThat(pseudos(read(get("/api/share/profile/space")).get("friends"))).isEqualTo(neuf.pseudo());
        assertThat(pseudos(read(get("/api/share/profile/space").with(user(neuf))).get("friends")))
                .isEqualTo(IDENTITE_DE_TEST.pseudo());

        // The friend opens the empty page; anyone else gets the 404, and does not see the link to it.
        read(get("/api/public/profiles/{pseudo}", neuf.pseudo()));
        AppUserDetailsService.Principal other = account("autre");
        mockMvc.perform(get("/api/public/profiles/{pseudo}", neuf.pseudo()).with(user(other)))
                .andExpect(status().isNotFound());
        AppUserDetailsService.Principal lea = account("lea");
        wishes(lea);
        mockMvc.perform(put("/api/friends/{pseudo}", lea.pseudo()).with(user(neuf))).andExpect(status().isNoContent());
        mockMvc.perform(put("/api/friends/{pseudo}", neuf.pseudo()).with(user(lea))).andExpect(status().isNoContent());
        assertThat(read(get("/api/public/profiles/{pseudo}", lea.pseudo()).with(user(other))).get("friends")).isEmpty();
    }

    @Test
    void a_friend_whose_page_is_closed_is_listed_to_the_owner_only() throws Exception {
        AppUserDetailsService.Principal sam = account("sam");
        wishes(sam);
        mockMvc.perform(put("/api/friends/{pseudo}", sam.pseudo())).andExpect(status().isNoContent());
        mockMvc.perform(put("/api/friends/{pseudo}", IDENTITE_DE_TEST.pseudo()).with(user(sam)))
                .andExpect(status().isNoContent());

        mockMvc.perform(put("/api/share/profile").with(user(sam))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"open\":false}"))
                .andExpect(status().isOk());

        assertThat(pseudos(read(get("/api/share/profile/space")).get("friends"))).isEqualTo(sam.pseudo());
        AppUserDetailsService.Principal lea = account("lea");
        wishes(lea);
        mockMvc.perform(put("/api/friends/{pseudo}", lea.pseudo()).with(user(sam))).andExpect(status().isNoContent());
        mockMvc.perform(put("/api/friends/{pseudo}", sam.pseudo()).with(user(lea))).andExpect(status().isNoContent());
        assertThat(read(get("/api/public/profiles/{pseudo}", lea.pseudo())).get("friends")).isEmpty();
    }

    @Test
    void a_closed_page_cannot_be_asked_but_a_request_it_sent_can_be_accepted() throws Exception {
        AppUserDetailsService.Principal noa = account("noa");
        mockMvc.perform(put("/api/share/profile").with(user(noa))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"open\":false}"))
                .andExpect(status().isOk());

        mockMvc.perform(put("/api/friends/{pseudo}", noa.pseudo())).andExpect(status().isNotFound());

        mockMvc.perform(put("/api/friends/{pseudo}", IDENTITE_DE_TEST.pseudo()).with(user(noa)))
                .andExpect(status().isNoContent());
        mockMvc.perform(put("/api/friends/{pseudo}", noa.pseudo())).andExpect(status().isNoContent());
        assertThat(pseudos(read(get("/api/friends")).get("friends"))).isEqualTo(noa.pseudo());
    }

    @Test
    void the_search_finds_open_pages_that_show_something_the_closest_first() throws Exception {
        String mot = "zq" + UUID.randomUUID().toString().substring(0, 4);
        AppUserDetailsService.Principal loin = account("a" + mot);
        AppUserDetailsService.Principal proche = account(mot);
        AppUserDetailsService.Principal vide = account(mot + "v");
        AppUserDetailsService.Principal ferme = account(mot + "f");
        for (AppUserDetailsService.Principal avecUneEnvie : List.of(loin, proche, ferme)) {
            wishes(avecUneEnvie);
        }
        mockMvc.perform(put("/api/share/profile").with(user(ferme))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"open\":false}"))
                .andExpect(status().isOk());

        JsonNode found = read(get("/api/friends/search").param("q", mot.toUpperCase()));

        // Starting with the text first; the empty page and the closed one are not offered.
        assertThat(pseudos(found)).isEqualTo(proche.pseudo() + " " + loin.pseudo());
        assertThat(vide.pseudo()).isNotNull();
        assertThat(read(get("/api/friends/search").param("q", "z")).size()).isZero();
    }

    /** A favorite, written in the name of the account: a page with it is not empty. */
    private void wishes(AppUserDetailsService.Principal account) {
        Entity work = entities.save(Entity.create(EntityTypeFixtures.MANGA.id(), "Favori " + UUID.randomUUID()));
        entityManager.flush();
        favorites.add(account.id(), work.id());
    }

    @Test
    void an_unknown_pseudo_answers_404_and_oneself_400() throws Exception {
        mockMvc.perform(put("/api/friends/{pseudo}", "personne" + UUID.randomUUID().toString().substring(0, 6)))
                .andExpect(status().isNotFound());
        mockMvc.perform(put("/api/friends/{pseudo}", IDENTITE_DE_TEST.pseudo()))
                .andExpect(status().isBadRequest());
    }
}
