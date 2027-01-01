package com.iozycore.integration.http;

import org.junit.jupiter.api.Test;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasItem;
import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** The comics are a category like the others: shipped, counted by album, added at once up to an album. */
class ComicHttpContractTest extends HttpContractTestBase {

    private static final String COMIC = "00000000-0000-0000-0000-000000000005";

    private JsonNode add(String title, int volumes) throws Exception {
        return new ObjectMapper().readTree(mockMvc.perform(post("/api/entities/quick-add").contentType(APPLICATION_JSON)
                        .content(json(Map.of("entityTypeId", COMIC, "title", title, "condition", "NEW", "volumesUpTo", volumes))))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString());
    }

    @Test
    void the_category_is_shipped_with_its_source() throws Exception {
        mockMvc.perform(get("/api/entity-types")).andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.code == 'COMIC')].label").value(hasItem("BD")))
                .andExpect(jsonPath("$[?(@.code == 'COMIC')].builtIn").value(hasItem(true)))
                .andExpect(jsonPath("$[?(@.code == 'COMIC')].hasMetadataProvider").value(hasItem(true)));
    }

    @Test
    void the_first_albums_are_added_at_once_and_never_twice() throws Exception {
        String title = "Série " + UUID.randomUUID();
        String work = add(title, 3).path("entityId").asString();
        JsonNode more = add(title, 5);
        assertThat(more.path("entityId").asString()).isEqualTo(work);
        assertThat(more.path("added").asInt()).isEqualTo(2);
        assertThat(add(title, 5).path("ownershipId").isNull()).isTrue();

        mockMvc.perform(get("/api/works/" + work)).andExpect(status().isOk()).andExpect(jsonPath("$.ownedCount").value(5));
        mockMvc.perform(post("/api/entities/quick-add").contentType(APPLICATION_JSON)
                        .content(json(Map.of("entityTypeId", COMIC, "title", title, "condition", "NEW", "volumesUpTo", 0))))
                .andExpect(status().isBadRequest());
    }

    @Test
    void a_list_completes_a_series_the_source_keeps_badly() throws Exception {
        String work = add("Série " + UUID.randomUUID(), 1).path("entityId").asString();
        mockMvc.perform(post("/api/entities/" + work + "/checklist").contentType(APPLICATION_JSON)
                        .content(json(Map.of("items", java.util.List.of(Map.of("number", 1, "title", "Le premier"), Map.of("number", 2, "title", "Le second"))))))
                .andExpect(status().isOk()).andExpect(jsonPath("$.added").value(1));
    }

    @Test
    void an_id_that_is_not_one_is_refused() throws Exception {
        mockMvc.perform(get("/api/comics/albums").param("bnfId", "x\" or 1")).andExpect(status().isBadRequest());
    }
}
