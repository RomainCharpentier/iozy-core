package com.iozycore.integration.http;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.iozycore.core.domain.catalog.EntityTypeFixtures;
import org.junit.jupiter.api.Test;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** A work no source knows: any account adds it, it waits for a check, an administrator settles. */
class WorkReviewHttpContractTest extends HttpContractTestBase {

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
        return node.get("entityId").asText();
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
    void an_unreadable_date_writes_nothing() throws Exception {
        mockMvc.perform(post("/api/entities/quick-add").contentType(APPLICATION_JSON).content(json(Map.of(
                        "entityTypeId", EntityTypeFixtures.VIDEO_GAME.id(), "title", title, "condition", "NEW",
                        "byHand", true, "attributes", Map.of("releaseDate", "un jour")))))
                .andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/entities/search").param("q", title)).andExpect(jsonPath("$").isEmpty());
    }

    /** A volume label too long for its column: the page must not stay behind without its mark. */
    @Test
    @Transactional(propagation = Propagation.NOT_SUPPORTED) // the request must roll back its own transaction
    void an_add_that_fails_halfway_leaves_no_page_behind() throws Exception {
        mockMvc.perform(post("/api/entities/quick-add").contentType(APPLICATION_JSON).content(json(Map.of(
                        "entityTypeId", EntityTypeFixtures.MANGA.id(), "title", title, "condition", "NEW",
                        "byHand", true, "volumeNumber", 1, "edition", "x".repeat(400)))))
                .andExpect(status().is4xxClientError());
        mockMvc.perform(get("/api/entities/search").param("q", title)).andExpect(jsonPath("$").isEmpty());
    }
}
