package com.iozycore.manga.infrastructure.deals.gemini;

import com.iozycore.manga.domain.deals.ConfidenceLevel;
import com.iozycore.manga.domain.deals.EditionSuggestion;
import com.iozycore.manga.domain.EditionTier;
import com.iozycore.core.testing.GeminiClients;
import com.iozycore.core.testing.InMemoryAiResponseCache;
import com.iozycore.core.testing.ScriptedGeminiTransport;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;

class GeminiEditionAdvisorTest {

    // generateContent envelope - "text" carries the business JSON as requested from the model
    // (generationConfig.responseMimeType=application/json).
    private static final String SAMPLE_RESPONSE = """
            {
              "candidates": [
                {
                  "content": {
                    "parts": [
                      {
                        "text": "{\\"totalVolumes\\": 12, \\"publisher\\": \\"Kana\\", \\"retailPriceNewPerVolume\\": 7.5, \\"outOfPrint\\": false, \\"betterEditionAnnounced\\": false, \\"betterEditionNote\\": null, \\"editionTier\\": \\"STANDARD\\", \\"confidence\\": \\"MEDIUM\\", \\"rationale\\": \\"Série terminée en 12 tomes chez Kana.\\"}"
                      }
                    ]
                  }
                }
              ]
            }
            """;

    @Test
    void no_api_key_configured_means_no_call_and_an_empty_result() {
        // apiKey (@Value) stays at its Java default value (null) outside a Spring container - same convention
        // as IgdbMetadataProvider/GoogleBooksHttpClient: never an exception, just absent.
        GeminiEditionAdvisor advisor = new GeminiEditionAdvisor(GeminiClients.withoutKey());

        Optional<EditionSuggestion> suggestion = advisor.suggestReferenceData("Death Note", "Black Édition");

        assertThat(suggestion).isEmpty();
    }

    @Test
    void parses_a_generate_content_response_into_an_edition_suggestion() throws Exception {
        GeminiEditionAdvisor advisor = new GeminiEditionAdvisor(GeminiClients.withoutKey());

        Optional<EditionSuggestion> suggestion = advisor.parseSuggestion(SAMPLE_RESPONSE);

        assertThat(suggestion).isPresent();
        EditionSuggestion value = suggestion.get();
        assertThat(value.totalVolumes()).isEqualTo(12);
        assertThat(value.publisher()).isEqualTo("Kana");
        assertThat(value.retailPriceNewPerVolume()).isEqualByComparingTo(new BigDecimal("7.5"));
        assertThat(value.outOfPrint()).isFalse();
        assertThat(value.betterEditionAnnounced()).isFalse();
        assertThat(value.betterEditionNote()).isNull();
        assertThat(value.tier()).isEqualTo(EditionTier.STANDARD);
        assertThat(value.confidence()).isEqualTo(ConfidenceLevel.MEDIUM);
        assertThat(value.rationale()).contains("12 tomes");
    }

    @Test
    void an_unparseable_or_empty_response_yields_an_empty_result_never_an_exception() throws Exception {
        GeminiEditionAdvisor advisor = new GeminiEditionAdvisor(GeminiClients.withoutKey());

        assertThat(advisor.parseSuggestion("""
                { "candidates": [] }
                """)).isEmpty();
    }

    @Test
    void an_unknown_confidence_or_tier_value_falls_back_safely_instead_of_failing() throws Exception {
        GeminiEditionAdvisor advisor = new GeminiEditionAdvisor(GeminiClients.withoutKey());

        Optional<EditionSuggestion> suggestion = advisor.parseSuggestion("""
                {
                  "candidates": [
                    { "content": { "parts": [ { "text": "{\\"editionTier\\": \\"NOT_A_REAL_TIER\\", \\"confidence\\": \\"VERY_SURE\\"}" } ] } }
                  ]
                }
                """);

        assertThat(suggestion).isPresent();
        // Confidence never guessed upwards: an unrecognised value falls back to LOW, never HIGH/MEDIUM.
        assertThat(suggestion.get().confidence()).isEqualTo(ConfidenceLevel.LOW);
        assertThat(suggestion.get().tier()).isNull();
    }

    @Test
    void the_same_edition_asked_twice_reaches_gemini_once() {
        ScriptedGeminiTransport gemini = new ScriptedGeminiTransport().then(ScriptedGeminiTransport.answer(
                "{\"totalVolumes\": 12, \"publisher\": \"Kana\", \"confidence\": \"MEDIUM\"}"));
        GeminiEditionAdvisor advisor = new GeminiEditionAdvisor(
                GeminiClients.scripted(gemini, new InMemoryAiResponseCache()));

        Optional<EditionSuggestion> first = advisor.suggestReferenceData("Death Note", "Black Édition");
        Optional<EditionSuggestion> second = advisor.suggestReferenceData("Death Note", "Black Édition");

        assertThat(gemini.sends()).isEqualTo(1);
        assertThat(first).isPresent();
        assertThat(second).contains(first.get());
    }

    @Test
    void a_refused_call_is_not_kept_the_next_one_asks_again() {
        ScriptedGeminiTransport gemini = new ScriptedGeminiTransport()
                .then(ScriptedGeminiTransport.status(503))
                .then(ScriptedGeminiTransport.answer("{\"publisher\": \"Kana\", \"confidence\": \"LOW\"}"));
        GeminiEditionAdvisor advisor = new GeminiEditionAdvisor(
                GeminiClients.scripted(gemini, new InMemoryAiResponseCache()));

        assertThat(advisor.suggestReferenceData("Death Note", "Black Édition")).isEmpty();
        assertThat(advisor.suggestReferenceData("Death Note", "Black Édition")).isPresent();
        assertThat(gemini.sends()).isEqualTo(2);
    }
}
