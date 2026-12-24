package com.iozycore.integration.http;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.TestPropertySource;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** The real Gemini path with a limit of zero: every route says so, and no call can leave the test. */
@TestPropertySource(properties = {"gemini.api-key=test-key", "gemini.daily-calls-per-account=0"})
class DailyAiLimitHttpContractTest extends HttpContractTestBase {

    private static final String MESSAGE = "Limite du jour atteinte, reviens demain";

    private static MockMultipartFile photo() {
        byte[] bytes = new byte[64];
        bytes[0] = (byte) 0xFF;
        bytes[1] = (byte) 0xD8;
        bytes[2] = (byte) 0xFF;
        bytes[3] = (byte) 0xE0;
        return new MockMultipartFile("photos", "shelf.jpg", "image/jpeg", bytes);
    }

    @Test
    void the_photos_of_a_shelf_answer_429() throws Exception {
        mockMvc.perform(multipart("/api/shelf-import/analyze-photos").file(photo()))
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.error").value(MESSAGE));
    }

    @Test
    void the_photos_of_a_listing_answer_429() throws Exception {
        mockMvc.perform(multipart("/api/recognition/analyze-photos").file(photo()))
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.error").value(MESSAGE));
    }

    @Test
    void the_draft_of_an_edition_answers_429() throws Exception {
        mockMvc.perform(get("/api/purchase-analysis/editions/ai-suggestion")
                        .param("seriesTitle", "Limit Series").param("editionName", "Perfect"))
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.error").value(MESSAGE));
    }
}
