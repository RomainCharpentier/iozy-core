package com.iozycore.integration.http;

import com.iozycore.core.domain.catalog.EntityTypeRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasItem;
import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** A collection of one's own mixes what a source knows and what is typed by hand, as one collection. */
class MixedCollectionHttpContractTest extends HttpContractTestBase {

    @Autowired
    private EntityTypeRepository types;

    private final String code = "ZZVINYL_" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();

    private String category(List<String> sources) throws Exception {
        String answer = mockMvc.perform(post("/api/entity-types").with(user(IDENTITE_ADMIN)).contentType(APPLICATION_JSON)
                        .content(json(Map.of("code", code, "label", "Vinyles " + code, "enabledSources", sources))))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return new ObjectMapper().readTree(answer).path("id").asString();
    }

    private String add(String type, String title, Map<String, Object> attributes, boolean byHand) throws Exception {
        Map<String, Object> body = new HashMap<>(Map.of("entityTypeId", type, "title", title, "condition", "NEW",
                "attributes", attributes, "byHand", byHand));
        String answer = mockMvc.perform(post("/api/entities/quick-add").contentType(APPLICATION_JSON).content(json(body)))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return new ObjectMapper().readTree(answer).path("entityId").asString();
    }

    @Test
    void a_category_of_ones_own_ticks_its_sources_and_changes_them_later() throws Exception {
        mockMvc.perform(get("/api/entity-types/sources")).andExpect(status().isOk())
                .andExpect(jsonPath("$[*].code").value(hasItem("BNF")));
        String id = category(List.of("BNF"));

        mockMvc.perform(get("/api/entity-types/" + id)).andExpect(jsonPath("$.hasMetadataProvider").value(true))
                .andExpect(jsonPath("$.sources[?(@.code == 'BNF')].enabled").value(true))
                .andExpect(jsonPath("$.sources[?(@.code == 'UPCITEMDB')].enabled").value(false));

        mockMvc.perform(patch("/api/entity-types/" + id).with(user(IDENTITE_ADMIN)).contentType(APPLICATION_JSON)
                        .content(json(Map.of("label", "Vinyles", "enabledSources", List.of()))))
                .andExpect(status().isOk()).andExpect(jsonPath("$.hasMetadataProvider").value(false));
        assertThat(types.findById(UUID.fromString(id)).orElseThrow().enabledSources()).isEmpty();
    }

    @Test
    void ten_works_of_a_source_and_ten_typed_ones_are_one_collection_of_twenty() throws Exception {
        String type = category(List.of("BNF"));
        String typed = null;
        for (int i = 0; i < 10; i++) {
            add(type, "Source " + i, Map.of("bnfId", "cb" + i, "publisher", "EMI"), false);
            typed = add(type, "Main " + i, Map.of("publisher", "Chez moi"), true);
        }
        JsonNode works = new ObjectMapper().readTree(mockMvc.perform(get("/api/works")).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString());
        int owned = 0;
        int total = 0;
        for (JsonNode work : works) {
            if (type.equals(work.path("entityTypeId").asString())) {
                owned += work.path("ownedCount").asInt();
                total += work.path("totalCount").asInt();
            }
        }
        assertThat(List.of(owned, total)).containsExactly(20, 20);

        // The typed one is linked afterwards: what was typed stays, the empty fields are filled.
        link(typed, "cb99").andExpect(status().isOk()).andExpect(jsonPath("$.attributes.publisher").value("Chez moi"))
                .andExpect(jsonPath("$.attributes.author").value("Daft Punk"));
        mockMvc.perform(get("/api/works/" + typed)).andExpect(jsonPath("$.toCheck").value(false));
        // Once more, as a reload does.
        link(typed, "cb99").andExpect(jsonPath("$.attributes.publisher").value("Chez moi"));
        // Another work has this id: two pages of one work would be born.
        link(add(type, "Encore un", Map.of(), true), "cb3").andExpect(status().isConflict());
    }

    private org.springframework.test.web.servlet.ResultActions link(String work, String bnfId) throws Exception {
        return mockMvc.perform(patch("/api/entities/" + work).param("origine", "source").contentType(APPLICATION_JSON)
                .content(json(Map.of("bnfId", bnfId, "publisher", "Virgin", "author", "Daft Punk"))));
    }

    @Test
    void a_list_to_tick_gives_its_total_and_brings_nothing_twice() throws Exception {
        String work = add(category(List.of()), "Timbres 2024", Map.of(), true);
        Map<String, Object> list = Map.of("items", List.of(
                Map.of("title", "Marianne", "number", 1, "year", "2024", "code", "3384442032803"),
                Map.of("title", "Marianne", "number", 2), Map.of("number", 3)));

        mockMvc.perform(post("/api/entities/" + work + "/checklist").contentType(APPLICATION_JSON).content(json(list)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.added").value(3));
        mockMvc.perform(post("/api/entities/" + work + "/checklist").contentType(APPLICATION_JSON).content(json(list)))
                .andExpect(jsonPath("$.added").value(0)).andExpect(jsonPath("$.completed").value(0));
        mockMvc.perform(get("/api/entities/" + work)).andExpect(jsonPath("$.variants.length()").value(3))
                .andExpect(jsonPath("$.variants[*].label").value(hasItem("N° 3")))
                .andExpect(jsonPath("$.variants[?(@.label == 'Marianne')].attributes.yearPublished").value("2024"));

        mockMvc.perform(post("/api/entities/" + work + "/checklist").contentType(APPLICATION_JSON)
                        .content(json(Map.of("items", List.of(Map.of("number", 4), Map.of("title", "X", "code", "12"))))))
                .andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/entities/" + work)).andExpect(jsonPath("$.variants.length()").value(3));
    }
}
