package com.iozycore.integration.http;

import org.junit.jupiter.api.Test;

import static org.hamcrest.Matchers.greaterThanOrEqualTo;
import static org.hamcrest.Matchers.hasItem;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** The state of the instance is for the administrator only, and every line can be read on a real database. */
class InstanceHealthHttpContractTest extends HttpContractTestBase {

    @Test
    void an_ordinary_account_is_refused_with_403() throws Exception {
        mockMvc.perform(get("/api/admin/health")).andExpect(status().isForbidden());
    }

    @Test
    void the_administrator_reads_every_line() throws Exception {
        mockMvc.perform(get("/api/admin/health").with(user(IDENTITE_ADMIN)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.version").isNotEmpty())
                .andExpect(jsonPath("$.releases.scheduled").isBoolean())
                .andExpect(jsonPath("$.accounts").value(greaterThanOrEqualTo(2)))
                .andExpect(jsonPath("$.covers").exists())
                .andExpect(jsonPath("$.sources[*].name").value(hasItem("BnF")))
                .andExpect(jsonPath("$.sources[*].name").value(hasItem("Gemini")));
    }
}
