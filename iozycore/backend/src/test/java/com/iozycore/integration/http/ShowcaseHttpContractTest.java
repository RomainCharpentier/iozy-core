package com.iozycore.integration.http;

import com.iozycore.integration.PostgresIntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** The door is read by strangers: these requests are anonymous. The preparation is off, so nothing is ready. */
@AutoConfigureMockMvc
class ShowcaseHttpContractTest extends PostgresIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Test
    void a_stranger_reads_the_list_and_nothing_outside_it() throws Exception {
        mockMvc.perform(get("/api/public/showcase")).andExpect(status().isOk()).andExpect(content().json("[]"));
        mockMvc.perform(get("/api/public/showcase/not-in-the-list")).andExpect(status().isNotFound());
    }
}
