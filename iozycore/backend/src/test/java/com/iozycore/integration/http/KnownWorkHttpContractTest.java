package com.iozycore.integration.http;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.ResultActions;

import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** "Already read" on an idea of the home page, and its undo. */
class KnownWorkHttpContractTest extends HttpContractTestBase {

    @Autowired private JdbcTemplate jdbc;

    @Test
    void keeps_the_rating_and_adds_nothing_to_the_collection_nor_the_wishes() throws Exception {
        String title = "Vagabond " + UUID.randomUUID();
        String body = know(title, "READ").andExpect(status().isCreated()).andExpect(jsonPath("$.rating").value(9))
                .andReturn().getResponse().getContentAsString();
        String entityId = objectMapper.readTree(body).path("entityId").asString();

        mockMvc.perform(get("/api/works")).andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.entityId == '" + entityId + "')]").isEmpty());
        mockMvc.perform(get("/api/entities/" + entityId)).andExpect(jsonPath("$.attributes.mangaka").value("Inoue"));

        mockMvc.perform(delete("/api/experiences/" + objectMapper.readTree(body).path("id").asString())).andExpect(status().isNoContent());
        mockMvc.perform(get("/api/experiences").param("entityId", entityId)).andExpect(jsonPath("$").isEmpty());
    }

    @Test
    void refuses_what_is_not_a_work_or_not_an_experience_of_its_category() throws Exception {
        know(" ", "READ").andExpect(status().isBadRequest());
        know("Vagabond " + UUID.randomUUID(), "LISTENED").andExpect(status().isBadRequest());
        mockMvc.perform(post("/api/home/known-works").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(post("/api/home/pitches").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest());
    }

    private ResultActions know(String title, String experienceType) throws Exception {
        UUID manga = jdbc.queryForObject("SELECT id FROM entity_type WHERE code = 'MANGA'", UUID.class);
        assertThat(manga).isNotNull();
        return mockMvc.perform(post("/api/home/known-works").contentType(MediaType.APPLICATION_JSON).content(json(Map.of(
                "entityTypeId", manga, "title", title, "attributes", Map.of("mangaka", "Inoue"),
                "experienceType", experienceType, "occurredAt", "2026-12-30", "rating", 9))));
    }
}
