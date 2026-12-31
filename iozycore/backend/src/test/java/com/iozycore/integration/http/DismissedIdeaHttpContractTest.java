package com.iozycore.integration.http;

import com.iozycore.core.domain.insights.DismissedIdeas;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;

import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasItem;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** "Pas pour moi" and its undo, through the API. */
class DismissedIdeaHttpContractTest extends HttpContractTestBase {

    @Autowired private JdbcTemplate jdbc;
    @Autowired private DismissedIdeas ideas;

    @Test
    void dismisses_an_idea_once_and_takes_it_back() throws Exception {
        String title = "Chainsaw Man " + UUID.randomUUID();

        dismiss(title).andExpect(status().isNoContent());
        dismiss(title).andExpect(status().isNoContent());
        assertThat(rows(title)).isEqualTo(1);

        mockMvc.perform(delete("/api/home/dismissed-ideas").param("title", title)).andExpect(status().isNoContent());
        mockMvc.perform(delete("/api/home/dismissed-ideas").param("title", title)).andExpect(status().isNoContent());
        assertThat(rows(title)).isZero();
    }

    @Test
    void lists_what_was_dismissed_and_refuses_to_look_for_nothing() throws Exception {
        String title = "Naruto " + UUID.randomUUID();
        dismiss(title);
        mockMvc.perform(get("/api/home/dismissed-ideas")).andExpect(status().isOk())
                .andExpect(jsonPath("$", hasItem(title)));
        mockMvc.perform(delete("/api/home/dismissed-ideas").param("title", title));

        mockMvc.perform(post("/api/home/close-to").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void one_account_does_not_read_nor_clear_the_ideas_of_another() {
        UUID camille = UUID.randomUUID();
        UUID hugo = UUID.randomUUID();
        ideas.add(camille, "Pluto");
        ideas.remove(hugo, "Pluto");

        assertThat(ideas.of(camille)).containsExactly("Pluto");
        assertThat(ideas.of(hugo)).isEmpty();
        ideas.remove(camille, "Pluto");
    }

    @Test
    void refuses_a_title_that_is_empty_or_too_long_with_400() throws Exception {
        dismiss(" ").andExpect(status().isBadRequest());
        dismiss("x".repeat(DismissedIdeas.MAX_TITLE + 1)).andExpect(status().isBadRequest());
        mockMvc.perform(put("/api/home/dismissed-ideas").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest());
    }

    private org.springframework.test.web.servlet.ResultActions dismiss(String title) throws Exception {
        return mockMvc.perform(put("/api/home/dismissed-ideas").contentType(MediaType.APPLICATION_JSON)
                .content(json(Map.of("title", title))));
    }

    private Integer rows(String title) {
        return jdbc.queryForObject("SELECT count(*) FROM dismissed_idea WHERE title = ?", Integer.class, title);
    }

    @Test
    void refuses_a_request_for_texts_without_works() throws Exception {
        mockMvc.perform(post("/api/home/pitches").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest());
    }
}
