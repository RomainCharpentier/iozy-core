package com.iozycore.integration.http;

import tools.jackson.databind.JsonNode;
import com.iozycore.core.domain.catalog.Entity;
import com.iozycore.core.domain.catalog.EntityRepository;
import com.iozycore.core.domain.catalog.EntityTypeFixtures;
import com.iozycore.core.domain.experience.Experience;
import com.iozycore.core.domain.experience.ExperienceRepository;
import com.iozycore.core.domain.ownership.Ownership;
import com.iozycore.core.domain.ownership.OwnershipCondition;
import com.iozycore.core.domain.ownership.OwnershipRepository;
import com.iozycore.core.domain.tierlist.EntityRank;
import com.iozycore.core.domain.tierlist.EntityRankRepository;
import com.iozycore.core.domain.tierlist.Rank;
import com.iozycore.core.domain.tierlist.TierList;
import com.iozycore.core.domain.tierlist.TierListItem;
import com.iozycore.core.domain.tierlist.TierListItemRepository;
import com.iozycore.core.domain.tierlist.TierListRepository;
import com.iozycore.core.domain.user.AppUser;
import com.iozycore.core.domain.user.AppUserRepository;
import com.iozycore.core.domain.wishlist.WishlistEntry;
import com.iozycore.core.domain.wishlist.WishlistEntryRepository;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.http.HttpMethod;
import org.springframework.mock.web.MockMultipartFile;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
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
    @Autowired private EntityManager entityManager;
    @Autowired private ExperienceRepository experiences;
    @Autowired private EntityRankRepository ranks;
    @Autowired private TierListRepository tierLists;
    @Autowired private TierListItemRepository tierListItems;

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
        node.propertyNames().forEach(names::add);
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

        // avatarVersion is null without a photo.
        assertThat(fieldNames(page)).containsExactlyInAnyOrder("collection", "wishlist", "favorites", "avatarVersion",
                "memberSince", "copies", "activity", "newestFirst", "ratings", "tierLists", "friends");
        JsonNode universe = page.get("collection").get(0);
        assertThat(fieldNames(universe)).containsExactlyInAnyOrder("label", "code", "colorKey", "items");
        assertThat(fieldNames(universe.get("items").get(0))).containsExactlyInAnyOrder(
                "entityId", "title", "coverImageUrl", "editions", "ownedVolumeCount", "totalVolumes");
        assertThat(fieldNames(page.get("wishlist").get(0))).containsExactlyInAnyOrder(
                "entityId", "title", "coverImageUrl", "addedAt");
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
    void a_work_wished_volume_by_volume_is_one_wish() throws Exception {
        Entity pluto = work("Pluto");
        var tome1 = pluto.addVariant("Tome 1", java.util.Map.of("volumeNumber", 1));
        var tome2 = pluto.addVariant("Tome 2", java.util.Map.of("volumeNumber", 2));
        entities.save(pluto);
        entityManager.flush();
        wishes.save(WishlistEntry.addVariant(pluto.id(), tome1.id(), LocalDate.now()));
        wishes.save(WishlistEntry.addVariant(pluto.id(), tome2.id(), LocalDate.now()));

        assertThat(page(IDENTITE_DE_TEST.pseudo()).get("wishlist")).hasSize(1);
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
    void the_page_says_what_is_in_progress_what_arrived_last_and_the_ranks() throws Exception {
        Entity frieren = owned("Frieren");
        experiences.save(Experience.record_(frieren.id(), null, "READ", LocalDate.of(2025, 1, 4), 9, "Superbe, à relire"));
        experiences.save(Experience.record_(frieren.id(), null, "IN_PROGRESS", LocalDate.of(2025, 7, 3), null, null));
        // Started, then finished: no longer "in progress".
        Entity monster = owned("Monster");
        experiences.save(Experience.record_(monster.id(), null, "IN_PROGRESS", LocalDate.of(2024, 1, 2), null, null));
        experiences.save(Experience.record_(monster.id(), null, "READ", LocalDate.of(2024, 6, 1), null, null));
        Entity akira = work("Akira");
        ownerships.save(Ownership.acquire(akira.id(), null, OwnershipCondition.NEW, LocalDate.of(2020, 5, 2), null));
        ranks.save(EntityRank.assign(frieren.id(), Rank.S));
        TierList seinen = tierLists.save(TierList.create("Seinen", MANGA, Set.of(Rank.values()), null));
        TierListItem item = TierListItem.add(seinen.id(), monster.id());
        item.setRank(Rank.A);
        tierListItems.save(item);
        // Added to a list but not ranked: not shown.
        tierListItems.save(TierListItem.add(seinen.id(), akira.id()));
        entityManager.flush();

        JsonNode page = page(IDENTITE_DE_TEST.pseudo());

        assertThat(news(page)).containsExactlyInAnyOrder("ADDED " + frieren.title(), "ADDED " + monster.title(),
                "STARTED " + frieren.title(), "ADDED " + akira.title());
        JsonNode started = page.get("activity").get(2);
        assertThat(started.get("kind").asString()).isEqualTo("STARTED");
        assertThat(started.get("day").asString()).isEqualTo("2025-07-03");
        assertThat(page.get("newestFirst")).hasSize(3);
        assertThat(page.get("newestFirst").get(2).asString()).isEqualTo(akira.id().toString());
        assertThat(page.get("copies").asInt()).isEqualTo(3);
        assertThat(page.get("memberSince").asString()).matches("\\d{4}-\\d{2}");
        // Only the lists the owner made: the ranking of a universe is made of the ratings, and they are private.
        assertThat(page.get("tierLists")).hasSize(1);
        JsonNode custom = page.get("tierLists").get(0);
        assertThat(custom.get("name").asString()).isEqualTo("Seinen");
        assertThat(custom.get("rows")).hasSize(1);
        assertThat(custom.toString()).contains(monster.title()).doesNotContain(akira.title());
        // The rating and the comment of an experience stay private.
        assertThat(page.toString()).doesNotContain("Superbe").doesNotContain("\"rating\":9");
        assertThat(page.get("ratings")).isEmpty();
    }

    @Test
    void the_ratings_show_only_when_the_owner_says_so_and_never_the_comment() throws Exception {
        Entity frieren = owned("Frieren");
        experiences.save(Experience.record_(frieren.id(), null, "READ", LocalDate.of(2025, 1, 4), 9, "Superbe, à relire"));
        // A later reading that says nothing does not hide the rating; the one of a volume is not the work's.
        experiences.save(Experience.record_(frieren.id(), null, "IN_PROGRESS", LocalDate.of(2025, 7, 3), null, null));
        Entity monster = owned("Monster");
        experiences.save(Experience.record_(monster.id(), null, "READ", LocalDate.of(2024, 6, 1), 10, null));
        // Rated and not owned: the page only shows what is really owned.
        Entity wished = work("Akira");
        experiences.save(Experience.record_(wished.id(), null, "READ", LocalDate.of(2024, 6, 1), 3, null));
        entityManager.flush();
        assertThat(page(IDENTITE_DE_TEST.pseudo()).get("ratings")).isEmpty();
        assertThat(ratingsShown()).isFalse();

        showRatings(true);

        assertThat(ratingsShown()).isTrue();
        JsonNode page = page(IDENTITE_DE_TEST.pseudo());
        assertThat(page.get("ratings")).hasSize(2);
        assertThat(page.get("ratings").get(monster.id().toString()).asInt()).isEqualTo(10);
        assertThat(page.get("ratings").get(frieren.id().toString()).asInt()).isEqualTo(9);
        assertThat(news(page)).contains("RATED " + monster.title(), "RATED " + frieren.title());
        assertThat(page.toString()).doesNotContain(wished.title());
        assertThat(page.toString()).doesNotContain("Superbe");

        showRatings(false);
        assertThat(page(IDENTITE_DE_TEST.pseudo()).get("ratings")).isEmpty();
    }

    @Test
    void the_owner_reads_all_their_activity_and_a_visitor_none_of_the_private_one() throws Exception {
        Entity celeste = owned("Celeste");
        experiences.save(Experience.record_(celeste.id(), null, "FINISHED", LocalDate.of(2025, 7, 13), 8, "Dur mais beau"));
        Entity period = owned("Blue Period");
        experiences.save(Experience.record_(period.id(), null, "ABANDONED", LocalDate.of(2025, 7, 1), 5, null));
        entityManager.flush();

        JsonNode mine = objectMapper.readTree(mockMvc.perform(get("/api/share/profile/space")).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString());
        assertThat(news(mine)).contains("FINISHED " + celeste.title(), "DROPPED " + period.title());
        assertThat(mine.toString()).contains("Dur mais beau");
        assertThat(mine.get("ratings")).hasSize(2);

        JsonNode page = page(IDENTITE_DE_TEST.pseudo());
        assertThat(news(page)).containsExactlyInAnyOrder("ADDED " + celeste.title(), "ADDED " + period.title());
        assertThat(page.toString()).doesNotContain("Dur mais beau");
    }

    private static List<String> news(JsonNode page) {
        List<String> news = new ArrayList<>();
        page.get("activity").forEach(n -> news.add(n.get("kind").asString() + " " + n.get("title").asString()));
        return news;
    }

    private void showRatings(boolean shared) throws Exception {
        mockMvc.perform(put("/api/share/profile/ratings").contentType(MediaType.APPLICATION_JSON)
                .content("{\"shared\":" + shared + "}")).andExpect(status().isOk());
    }

    private boolean ratingsShown() throws Exception {
        return objectMapper.readTree(mockMvc.perform(get("/api/share/profile/ratings")).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString()).get("shared").asBoolean();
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
                // The day it arrived is public since 2026-12-12 ("activity"); the field that stores it never is.
                .contains("2024-03-14")
                .doesNotContain(ownership.id().toString())
                .doesNotContain("purchasePrice")
                .doesNotContain("acquiredAt")
                .doesNotContain("ownership")
                .contains(work.title())
                // The work of the shared catalog, so a signed-in visitor opens its page from the cover.
                .contains(work.id().toString());
    }

    @Test
    void the_favorites_come_in_the_order_chosen_with_a_title_and_a_cover_only() throws Exception {
        Entity naruto = owned("Naruto");
        Entity monster = wished("Monster");
        Entity berserk = owned("Berserk");
        // The favorites are written in native SQL, with a foreign key to the work: the works must be in the table.
        entityManager.flush();
        for (Entity favorite : List.of(monster, naruto, berserk)) {
            mockMvc.perform(put("/api/share/profile/favorites/{id}", favorite.id())).andExpect(status().isNoContent());
        }
        mockMvc.perform(delete("/api/share/profile/favorites/{id}", naruto.id())).andExpect(status().isNoContent());

        mockMvc.perform(get("/api/share/profile/favorites"))
                .andExpect(jsonPath("$[0]").value(monster.id().toString()))
                .andExpect(jsonPath("$[1]").value(berserk.id().toString()))
                .andExpect(jsonPath("$.length()").value(2));
        JsonNode favorites = page(IDENTITE_DE_TEST.pseudo()).get("favorites");
        assertThat(favorites).hasSize(2);
        assertThat(favorites.get(0).get("title").asString()).isEqualTo(monster.title());
        assertThat(fieldNames(favorites.get(0))).containsExactlyInAnyOrder("entityId", "title", "coverImageUrl");
        mockMvc.perform(put("/api/share/profile/favorites/{id}", UUID.randomUUID())).andExpect(status().isNotFound());
    }

    @Test
    void a_favorite_put_back_takes_its_place_again() throws Exception {
        Entity naruto = owned("Naruto");
        Entity monster = owned("Monster");
        entityManager.flush();
        for (Entity favorite : List.of(naruto, monster)) {
            mockMvc.perform(put("/api/share/profile/favorites/{id}", favorite.id())).andExpect(status().isNoContent());
        }
        mockMvc.perform(delete("/api/share/profile/favorites/{id}", naruto.id())).andExpect(status().isNoContent());

        mockMvc.perform(put("/api/share/profile/favorites/{id}", naruto.id()).param("before", monster.id().toString()))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/share/profile/favorites"))
                .andExpect(jsonPath("$[0]").value(naruto.id().toString()))
                .andExpect(jsonPath("$[1]").value(monster.id().toString()));
    }

    @Test
    void the_favorites_stop_at_ten_until_one_leaves() throws Exception {
        List<Entity> works = new java.util.ArrayList<>();
        for (int i = 0; i < 11; i++) works.add(work("Favori " + i));
        entityManager.flush();
        for (Entity work : works.subList(0, 10)) {
            mockMvc.perform(put("/api/share/profile/favorites/{id}", work.id())).andExpect(status().isNoContent());
        }

        mockMvc.perform(put("/api/share/profile/favorites/{id}", works.get(10).id())).andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("tu as déjà 10 favoris, c'est le maximum."));
        // One already chosen is not one more.
        mockMvc.perform(put("/api/share/profile/favorites/{id}", works.get(0).id())).andExpect(status().isNoContent());
        mockMvc.perform(delete("/api/share/profile/favorites/{id}", works.get(0).id())).andExpect(status().isNoContent());
        mockMvc.perform(put("/api/share/profile/favorites/{id}", works.get(10).id())).andExpect(status().isNoContent());
        mockMvc.perform(get("/api/share/profile/favorites")).andExpect(jsonPath("$.length()").value(10));
    }

    @Test
    void the_profile_of_its_owner_is_the_page_even_closed() throws Exception {
        Entity frieren = wished("Frieren");
        mockMvc.perform(put("/api/share/profile").contentType("application/json").content("{\"open\":false}"));

        mockMvc.perform(get("/api/share/profile/space"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.wishlist[0].title").value(frieren.title()));
    }

    @Test
    void a_photo_is_kept_as_a_square_jpeg_and_shown_while_the_page_is_open() throws Exception {
        wished("Frieren");
        String pseudo = IDENTITE_DE_TEST.pseudo();
        ByteArrayOutputStream png = new ByteArrayOutputStream();
        ImageIO.write(new BufferedImage(300, 200, BufferedImage.TYPE_INT_ARGB), "png", png);

        mockMvc.perform(multipart(HttpMethod.PUT, "/api/share/profile/avatar")
                        .file(new MockMultipartFile("image", "moi.png", "image/png", png.toByteArray())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.avatarVersion").isNumber());

        byte[] served = mockMvc.perform(get("/api/public/profiles/{pseudo}/avatar", pseudo))
                .andExpect(status().isOk())
                .andExpect(content().contentType("image/jpeg"))
                .andReturn().getResponse().getContentAsByteArray();
        BufferedImage image = ImageIO.read(new ByteArrayInputStream(served));
        assertThat(image.getWidth()).isEqualTo(256);
        assertThat(image.getHeight()).isEqualTo(256);
        mockMvc.perform(get("/api/auth/me")).andExpect(jsonPath("$.avatarVersion").isNumber());
        assertThat(page(pseudo).get("avatarVersion").isNumber()).isTrue();

        mockMvc.perform(put("/api/share/profile").contentType("application/json").content("{\"open\":false}"));
        mockMvc.perform(get("/api/public/profiles/{pseudo}/avatar", pseudo)).andExpect(status().isNotFound());
        mockMvc.perform(get("/api/share/profile/avatar")).andExpect(status().isOk());

        mockMvc.perform(delete("/api/share/profile/avatar")).andExpect(status().isNoContent());
        mockMvc.perform(get("/api/share/profile/avatar")).andExpect(status().isNotFound());
        mockMvc.perform(get("/api/auth/me")).andExpect(jsonPath("$.avatarVersion").value(nullValue()));
    }

    @Test
    void a_file_that_is_not_an_image_is_refused_with_the_reason() throws Exception {
        mockMvc.perform(multipart(HttpMethod.PUT, "/api/share/profile/avatar")
                        .file(new MockMultipartFile("image", "moi.png", "image/png", "<svg onload=alert(1)>".getBytes())))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("Image illisible : envoie une photo en JPEG ou en PNG."));
        mockMvc.perform(get("/api/share/profile/avatar")).andExpect(status().isNotFound());
    }

    @Test
    void a_share_link_already_sent_no_longer_answers() throws Exception {
        // The "Partager" screen is gone (2026-12-11): nobody could close an old link anymore.
        mockMvc.perform(get("/api/public/share/{token}", "un-ancien-jeton")).andExpect(status().isNotFound());
        mockMvc.perform(get("/api/share")).andExpect(status().isNotFound());
    }
}
