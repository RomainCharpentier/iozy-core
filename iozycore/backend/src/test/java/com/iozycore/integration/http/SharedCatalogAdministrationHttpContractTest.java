package com.iozycore.integration.http;

import org.junit.jupiter.api.Test;

import java.util.Map;

import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * <b>The collection categories and the reference editions are read by everyone,
 * and changed only by an administrator.</b>
 *
 * <p>Like the tags (see {@link TagsAdministresHttpContractTest}), they belong to the
 * shared catalog: a change made by one account shows for all the others. The
 * refusal is checked on the server, whatever the screen offers.
 *
 * <p>The default identity of this suite is NOT an administrator.
 */
class SharedCatalogAdministrationHttpContractTest extends HttpContractTestBase {

    @Test
    void any_signed_in_account_can_read_categories_and_editions() throws Exception {
        mockMvc.perform(get("/api/entity-types")).andExpect(status().isOk());
        mockMvc.perform(get("/api/purchase-analysis/editions/all")).andExpect(status().isOk());
    }

    @Test
    void a_regular_account_cannot_create_change_or_remove_a_category() throws Exception {
        mockMvc.perform(post("/api/entity-types").contentType(APPLICATION_JSON)
                        .content(json(Map.of("code", "FIGURINE", "label", "Figurines"))))
                .andExpect(status().isForbidden());
        mockMvc.perform(patch("/api/entity-types/{id}", ABSENT).contentType(APPLICATION_JSON)
                        .content(json(Map.of("label", "Autre"))))
                .andExpect(status().isForbidden());
        mockMvc.perform(delete("/api/entity-types/{id}", ABSENT)).andExpect(status().isForbidden());
    }

    @Test
    void a_regular_account_cannot_create_change_or_remove_a_reference_edition() throws Exception {
        mockMvc.perform(post("/api/purchase-analysis/editions").contentType(APPLICATION_JSON)
                        .content(json(Map.of("seriesTitle", "Naruto", "editionName", "Kana"))))
                .andExpect(status().isForbidden());
        mockMvc.perform(patch("/api/purchase-analysis/editions/{id}", ABSENT).contentType(APPLICATION_JSON)
                        .content(json(Map.of("totalVolumes", 72))))
                .andExpect(status().isForbidden());
        mockMvc.perform(delete("/api/purchase-analysis/editions/{id}", ABSENT)).andExpect(status().isForbidden());
    }

    @Test
    void a_regular_account_still_runs_its_own_purchase_analysis() throws Exception {
        // Only the edition routes are closed: the rest of /api/purchase-analysis
        // belongs to the account. A 403 here would mean the rule matched too wide.
        mockMvc.perform(get("/api/purchase-analysis/history")).andExpect(status().isOk());
        mockMvc.perform(get("/api/purchase-analysis/preferences")).andExpect(status().isOk());
    }
}
