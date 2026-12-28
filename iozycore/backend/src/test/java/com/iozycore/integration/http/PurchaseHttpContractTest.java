package com.iozycore.integration.http;

import com.fasterxml.jackson.databind.JsonNode;
import com.iozycore.core.application.QuickAddService;
import com.iozycore.core.domain.catalog.EntityTypeFixtures;
import com.iozycore.core.domain.ownership.OwnershipCondition;
import com.iozycore.manga.domain.MangaEdition;
import com.iozycore.manga.domain.MangaEditionRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;

import java.math.BigDecimal;
import java.util.Map;
import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** The "to buy" page through HTTP: what the collection cost, the list and "Je l'ai". */
class PurchaseHttpContractTest extends HttpContractTestBase {

    @Autowired private QuickAddService quickAddService;
    @Autowired private com.iozycore.boardgame.expansion.ExpansionCache expansionCache;
    @Autowired private com.iozycore.core.domain.ownership.OwnershipRepository ownershipRepository;
    @Autowired private MangaEditionRepository mangaEditionRepository;

    @Test
    void a_price_typed_by_the_user_is_ignored() throws Exception {
        JsonNode before = objectMapper.readTree(mockMvc.perform(get("/api/purchases/collection"))
                .andReturn().getResponse().getContentAsString());
        mockMvc.perform(post("/api/entities/quick-add").contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("entityTypeId", EntityTypeFixtures.BOARD_GAME.id(),
                                "title", "Azul " + UUID.randomUUID(), "condition", "NEW", "purchasePrice", 39.9))))
                .andExpect(status().is2xxSuccessful());

        mockMvc.perform(get("/api/purchases/collection"))
                .andExpect(jsonPath("$.spent").value(before.get("spent").doubleValue()))
                .andExpect(jsonPath("$.unpricedCount").value(before.get("unpricedCount").asInt() + 1));
    }

    @Test
    void je_l_ai_notes_the_new_price_of_the_edition() throws Exception {
        String serie = "Dr Stone " + UUID.randomUUID();
        UUID entityId = quickAddService.addNewEntityWithOwnership(EntityTypeFixtures.MANGA.id(), serie,
                OwnershipCondition.NEW, Map.of(), 3, "Glénat").entityId();
        // The volume added made its edition exist; the providers now know its price.
        MangaEdition edition = mangaEditionRepository.findByEntityIdAndEditionName(entityId, "Glénat").orElseThrow();
        mangaEditionRepository.save(edition.withUpdatedReferenceData(null, null, null, new BigDecimal("6.90"),
                null, null, null));
        JsonNode before = objectMapper.readTree(mockMvc.perform(get("/api/purchases/collection"))
                .andReturn().getResponse().getContentAsString());

        mockMvc.perform(post("/api/purchases/acquire").contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("entityId", entityId, "elementKey", "volume-1"))))
                .andExpect(status().isCreated());

        mockMvc.perform(get("/api/purchases/collection"))
                .andExpect(jsonPath("$.spent").value(
                        before.get("spent").decimalValue().add(new BigDecimal("6.90")).doubleValue()))
                .andExpect(jsonPath("$.pricedCount").value(before.get("pricedCount").asInt() + 1));
    }

    @Test
    void a_wish_is_on_the_list_and_je_l_ai_moves_it_to_the_collection() throws Exception {
        String title = "Cascadia " + UUID.randomUUID();
        String created = mockMvc.perform(post("/api/wishlist").contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("entityTypeId", EntityTypeFixtures.BOARD_GAME.id(), "title", title))))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        String entityId = objectMapper.readTree(created).get("entityId").asText();

        String list = mockMvc.perform(get("/api/purchases/to-buy"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.title == '" + title + "')].kind").value("WISH"))
                .andExpect(jsonPath("$[?(@.title == '" + title + "')].collectorStatus").value("ONGOING"))
                .andExpect(jsonPath("$[?(@.title == '" + title + "')].elements[0].key").value("work"))
                .andExpect(jsonPath("$[?(@.title == '" + title + "')].elements[0].state").value("WANTED"))
                .andReturn().getResponse().getContentAsString();
        System.out.println("GET /api/purchases/to-buy -> " + list.substring(0, Math.min(list.length(), 600)));

        String acquired = mockMvc.perform(post("/api/purchases/acquire").contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("entityId", entityId, "elementKey", "work"))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.ownershipId").isNotEmpty())
                .andExpect(jsonPath("$.entityId").value(entityId))
                .andExpect(jsonPath("$.wishRemoved").value(true))
                .andReturn().getResponse().getContentAsString();
        System.out.println("POST /api/purchases/acquire -> " + acquired);

        mockMvc.perform(get("/api/purchases/to-buy"))
                .andExpect(jsonPath("$[?(@.title == '" + title + "')]").isEmpty());
        mockMvc.perform(get("/api/works/{id}", entityId))
                .andExpect(jsonPath("$.ownedCount").value(1))
                .andExpect(jsonPath("$.elements[0].state").value("OWNED"));

        mockMvc.perform(post("/api/purchases/acquire").contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("entityId", entityId, "elementKey", "work"))))
                .andExpect(status().isConflict());
    }

    @Test
    void je_l_ai_on_a_gap_makes_the_volume_exist_in_the_edition_of_its_neighbour() throws Exception {
        String serie = "Vinland Saga " + UUID.randomUUID();
        UUID entityId = quickAddService.addNewEntityWithOwnership(EntityTypeFixtures.MANGA.id(), serie,
                OwnershipCondition.NEW, Map.of(), 3, "Kana").entityId();

        mockMvc.perform(get("/api/purchases/to-buy"))
                .andExpect(jsonPath("$[?(@.title == '" + serie + "')].kind").value("COMPLETE"))
                .andExpect(jsonPath("$[?(@.title == '" + serie + "')].elements[0].key").value("volume-1"));

        mockMvc.perform(post("/api/purchases/acquire").contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("entityId", entityId, "elementKey", "volume-1"))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.variantId").isNotEmpty())
                .andExpect(jsonPath("$.wishRemoved").value(false));

        mockMvc.perform(get("/api/works/{id}", entityId))
                .andExpect(jsonPath("$.elements[0].key").value("volume-1"))
                .andExpect(jsonPath("$.elements[0].state").value("OWNED"))
                .andExpect(jsonPath("$.ownedCount").value(2));
        mockMvc.perform(get("/api/entities/{id}", entityId))
                .andExpect(jsonPath("$.variants[?(@.attributes.volumeNumber == 1)].attributes.edition")
                        .value("Kana"));
    }

    @Test
    void je_l_ai_on_an_expansion_adds_the_expansion_and_never_a_second_game() throws Exception {
        String bggId = "9" + Math.abs(UUID.randomUUID().getMostSignificantBits() % 1_000_000);
        UUID game = quickAddService.addNewEntityWithOwnership(EntityTypeFixtures.BOARD_GAME.id(), "Catan " + bggId,
                OwnershipCondition.NEW, Map.of("bggId", bggId)).entityId();
        expansionCache.save(bggId, java.util.List.of(new com.iozycore.boardgame.expansion.BoardGameExpansion(
                bggId + "1", "Catan " + bggId + ": Seafarers", null, "1997")), java.time.Instant.now());

        String acquired = mockMvc.perform(post("/api/purchases/acquire").contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("entityId", game, "elementKey", "bgg-" + bggId + "1"))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.variantId").isNotEmpty())
                .andReturn().getResponse().getContentAsString();

        mockMvc.perform(get("/api/works/{id}", game))
                .andExpect(jsonPath("$.ownedCount").value(2))
                .andExpect(jsonPath("$.elements[1].state").value("OWNED"));
        // The copy it names is the expansion: "Annuler" deletes that one.
        UUID copy = UUID.fromString(objectMapper.readTree(acquired).get("ownershipId").asText());
        org.assertj.core.api.Assertions.assertThat(ownershipRepository.findById(copy).orElseThrow().variantId()).isPresent();
    }

    @Test
    void je_l_ai_refuses_what_it_cannot_find_or_read() throws Exception {
        mockMvc.perform(post("/api/purchases/acquire").contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("entityId", ABSENT, "elementKey", "work"))))
                .andExpect(status().isNotFound());
        UUID owned = quickAddService.addNewEntityWithOwnership(EntityTypeFixtures.BOARD_GAME.id(),
                "Wingspan " + UUID.randomUUID(), OwnershipCondition.NEW).entityId();
        mockMvc.perform(post("/api/purchases/acquire").contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("entityId", owned, "elementKey", "volume-99"))))
                .andExpect(status().isNotFound());
        mockMvc.perform(post("/api/purchases/acquire").contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("entityId", owned))))
                .andExpect(status().isBadRequest());
    }
}
