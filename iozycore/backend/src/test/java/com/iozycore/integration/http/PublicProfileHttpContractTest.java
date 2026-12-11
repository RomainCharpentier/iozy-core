package com.iozycore.integration.http;

import com.fasterxml.jackson.databind.JsonNode;
import com.iozycore.core.domain.catalog.Entity;
import com.iozycore.core.domain.catalog.EntityRepository;
import com.iozycore.core.domain.catalog.EntityTypeFixtures;
import com.iozycore.core.domain.ownership.Ownership;
import com.iozycore.core.domain.ownership.OwnershipCondition;
import com.iozycore.core.domain.ownership.OwnershipRepository;
import com.iozycore.core.domain.user.AppUser;
import com.iozycore.core.domain.user.AppUserRepository;
import com.iozycore.core.domain.wishlist.WishlistEntry;
import com.iozycore.core.domain.wishlist.WishlistEntryRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * The public page of an account at /u/pseudo: open by default, closed on demand
 * (owner, 2026-12-10). Since 2026-12-11 it is the only way to share: it shows
 * the works really owned and the wishes, nothing else.
 */
class PublicProfileHttpContractTest extends HttpContractTestBase {

    private static final UUID MANGA = EntityTypeFixtures.MANGA.id();

    @Autowired private EntityRepository entities;
    @Autowired private OwnershipRepository ownerships;
    @Autowired private WishlistEntryRepository wishes;
    @Autowired private AppUserRepository accounts;

    private Entity work(String prefix) {
        return entities.save(Entity.create(MANGA, prefix + " " + UUID.randomUUID()));
    }

    private Entity owned(String prefix) {
        Entity work = work(prefix);
        ownerships.save(Ownership.acquire(work.id(), null, OwnershipCondition.NEW, LocalDate.now(), null));
        return work;
    }

    private Entity wished(String prefix) {
        Entity work = work(prefix);
        wishes.save(WishlistEntry.add(work.id(), LocalDate.now()));
        return work;
    }

    private JsonNode page(String pseudo) throws Exception {
        String body = mockMvc.perform(get("/api/public/profiles/{pseudo}", pseudo))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(body);
    }

    private static List<String> fieldNames(JsonNode node) {
        List<String> names = new ArrayList<>();
        node.fieldNames().forEachRemaining(names::add);
        return names;
    }

    @Test
    void a_profile_is_public_by_default_and_its_owner_can_close_it() throws Exception {
        wished("Frieren");
        String pseudo = IDENTITE_DE_TEST.pseudo();

        mockMvc.perform(get("/api/share/profile")).andExpect(jsonPath("$.open").value(true));
        mockMvc.perform(get("/api/public/profiles/{pseudo}", pseudo.toUpperCase())).andExpect(status().isOk());

        mockMvc.perform(put("/api/share/profile").contentType("application/json").content("{\"open\":false}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.open").value(false));
        mockMvc.perform(get("/api/public/profiles/{pseudo}", pseudo)).andExpect(status().isNotFound());

        mockMvc.perform(put("/api/share/profile").contentType("application/json").content("{\"open\":true}"))
                .andExpect(jsonPath("$.open").value(true));
        mockMvc.perform(get("/api/public/profiles/{pseudo}", pseudo)).andExpect(status().isOk());
    }

    @Test
    void an_unknown_pseudo_answers_404() throws Exception {
        mockMvc.perform(get("/api/public/profiles/{pseudo}", "personne-" + UUID.randomUUID().toString().substring(0, 8)))
                .andExpect(status().isNotFound());
    }

    @Test
    void an_open_page_with_nothing_owned_nor_wished_answers_404() throws Exception {
        String pseudo = "vide" + UUID.randomUUID().toString().substring(0, 6);
        accounts.save(AppUser.nouveau(pseudo + "@example.com", "hash", pseudo));

        mockMvc.perform(get("/api/public/profiles/{pseudo}", pseudo))
                .andExpect(status().isNotFound());
    }

    @Test
    void the_page_has_exactly_the_collection_and_the_wishes() throws Exception {
        Entity naruto = owned("Naruto");
        Entity berserk = wished("Berserk");

        JsonNode page = page(IDENTITE_DE_TEST.pseudo());

        assertThat(fieldNames(page)).containsExactlyInAnyOrder("collection", "wishlist");
        JsonNode universe = page.get("collection").get(0);
        assertThat(fieldNames(universe)).containsExactlyInAnyOrder("label", "items");
        assertThat(fieldNames(universe.get("items").get(0))).containsExactlyInAnyOrder(
                "title", "coverImageUrl", "editions", "ownedVolumeCount", "totalVolumes");
        assertThat(fieldNames(page.get("wishlist").get(0))).containsExactlyInAnyOrder(
                "title", "coverImageUrl", "addedAt");
        assertThat(page.toString()).contains(naruto.title()).contains(berserk.title());
    }

    @Test
    void a_work_only_in_the_catalog_is_not_in_the_collection_and_a_wish_needs_no_copy() throws Exception {
        owned("Naruto");
        Entity catalogued = work("Ashita no Joe");
        Entity wish = wished("Monster");

        JsonNode page = page(IDENTITE_DE_TEST.pseudo());

        // The collection shows what one OWNS, never the plain catalog.
        assertThat(page.get("collection").toString()).doesNotContain(catalogued.title()).doesNotContain(wish.title());
        // Wanting is not owning: a wish without any copy is the most common case.
        assertThat(page.get("wishlist").toString()).contains(wish.title());
    }

    @Test
    void a_work_both_owned_and_wished_appears_in_both_sections() throws Exception {
        Entity vinland = owned("Vinland Saga");
        wishes.save(WishlistEntry.add(vinland.id(), LocalDate.now()));

        JsonNode page = page(IDENTITE_DE_TEST.pseudo());

        assertThat(page.get("collection").toString()).contains(vinland.title());
        assertThat(page.get("wishlist").toString()).contains(vinland.title());
    }

    @Test
    void no_private_data_ever_comes_out() throws Exception {
        Entity work = work("Death Note");
        Ownership ownership = Ownership.acquire(work.id(), null, OwnershipCondition.NEW, LocalDate.of(2024, 3, 14), null);
        ownership.updateNote("Cadeau de ma soeur, ne jamais revendre");
        ownership.updatePurchasePrice(new BigDecimal("249.99"));
        ownerships.save(ownership);
        wishes.save(WishlistEntry.add(work.id(), LocalDate.now()));

        // Look for the private data IN THE SERIALIZED RESPONSE, not in the
        // fields we thought of checking: this is what the network carries.
        String json = page(IDENTITE_DE_TEST.pseudo()).toString();

        assertThat(json)
                .doesNotContain("249.99")
                .doesNotContain("Cadeau de ma soeur")
                .doesNotContain("2024-03-14")
                .doesNotContain(work.id().toString())
                .doesNotContain("purchasePrice")
                .doesNotContain("acquiredAt")
                .doesNotContain("entityId")
                .doesNotContain("ownership")
                .contains(work.title());
    }

    @Test
    void a_share_link_already_sent_no_longer_answers() throws Exception {
        // The "Partager" screen is gone (2026-12-11): nobody could close an old link anymore.
        mockMvc.perform(get("/api/public/share/{token}", "un-ancien-jeton")).andExpect(status().isNotFound());
        mockMvc.perform(get("/api/share")).andExpect(status().isNotFound());
    }
}
