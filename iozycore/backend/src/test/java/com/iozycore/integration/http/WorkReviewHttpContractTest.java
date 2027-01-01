package com.iozycore.integration.http;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import com.iozycore.core.domain.catalog.EntityTypeFixtures;
import com.iozycore.core.application.review.CatalogueCheck;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import java.time.Instant;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** A work no source knows: any account adds it, it waits for a check, an administrator settles. */
class WorkReviewHttpContractTest extends HttpContractTestBase {

    @Autowired
    private CatalogueCheck check;

    private final String title = "Titre rare " + UUID.randomUUID();

    private String add(boolean byHand) throws Exception {
        Map<String, Object> body = new HashMap<>(Map.of("entityTypeId", EntityTypeFixtures.VIDEO_GAME.id(), "title", title,
                "condition", "NEW", "attributes", Map.of("releaseDate", "1994-03-02")));
        if (byHand) {
            body.put("byHand", true);
        }
        String answer = mockMvc.perform(post("/api/entities/quick-add").contentType(APPLICATION_JSON).content(json(body)))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        JsonNode node = new ObjectMapper().readTree(answer);
        return node.get("entityId").asString();
    }

    @Test
    void a_work_typed_by_hand_is_to_check_until_an_administrator_confirms_it() throws Exception {
        String id = add(true);

        mockMvc.perform(get("/api/works/" + id)).andExpect(status().isOk()).andExpect(jsonPath("$.toCheck").value(true));
        mockMvc.perform(get("/api/entities/" + id)).andExpect(jsonPath("$.champsSaisis[0]").value("releaseDate"));
        mockMvc.perform(get("/api/admin/works/to-check")).andExpect(status().isForbidden());
        mockMvc.perform(delete("/api/admin/works/" + id + "/to-check")).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/admin/works/to-check").with(user(IDENTITE_ADMIN))).andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.id == '" + id + "')].title").value(title));

        mockMvc.perform(delete("/api/admin/works/" + id + "/to-check").with(user(IDENTITE_ADMIN)))
                .andExpect(status().isNoContent());
        mockMvc.perform(get("/api/works/" + id)).andExpect(jsonPath("$.toCheck").value(false));
    }

    @Test
    void a_work_already_in_the_catalogue_is_never_put_back_to_check() throws Exception {
        String id = add(false);
        mockMvc.perform(get("/api/works/" + id)).andExpect(jsonPath("$.toCheck").value(false));

        add(true);
        mockMvc.perform(get("/api/works/" + id)).andExpect(jsonPath("$.toCheck").value(false));
    }

    @Test
    void the_six_questions_are_counted_for_an_administrator_only() throws Exception {
        String id = add(false);
        mockMvc.perform(get("/api/admin/works/check")).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/admin/works/check").with(user(IDENTITE_ADMIN))).andExpect(status().isOk())
                .andExpect(jsonPath("$[*].answers[?(@.question == 'IMAGE')].weak[?(@.id == '" + id + "')].title").value(title));
        assertThat(check.run(Instant.now())).isNotNegative();
        assertThat(check.run(Instant.now())).as("nothing changed since").isZero();
    }

    @Test
    void an_unreadable_date_writes_nothing() throws Exception {
        mockMvc.perform(post("/api/entities/quick-add").contentType(APPLICATION_JSON).content(json(Map.of(
                        "entityTypeId", EntityTypeFixtures.VIDEO_GAME.id(), "title", title, "condition", "NEW",
                        "byHand", true, "attributes", Map.of("releaseDate", "un jour")))))
                .andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/entities/search").param("q", title)).andExpect(jsonPath("$").isEmpty());
    }
}
