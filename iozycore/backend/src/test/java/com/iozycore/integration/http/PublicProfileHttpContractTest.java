package com.iozycore.integration.http;

import org.junit.jupiter.api.Test;

import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** The public page of an account at /u/pseudo: open by default, closed on demand (owner, 2026-12-10). */
class PublicProfileHttpContractTest extends HttpContractTestBase {

    @Test
    void a_profile_is_public_by_default_and_its_owner_can_close_it() throws Exception {
        String pseudo = IDENTITE_DE_TEST.pseudo();

        mockMvc.perform(get("/api/share/profile")).andExpect(jsonPath("$.open").value(true));
        mockMvc.perform(get("/api/public/profiles/{pseudo}", pseudo.toUpperCase()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.giftList").value(false));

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
}
