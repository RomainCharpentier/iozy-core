package com.iozycore.manga.infrastructure.deals.gemini;

import com.iozycore.manga.domain.deals.AiPriceEstimate;
import com.iozycore.manga.domain.deals.Condition;
import com.iozycore.manga.domain.deals.ConfidenceLevel;
import com.iozycore.manga.domain.deals.ListingItem;
import com.iozycore.core.testing.GeminiClients;
import com.iozycore.core.testing.InMemoryAiResponseCache;
import com.iozycore.core.testing.ScriptedGeminiTransport;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;

class GeminiMarketPriceAdvisorTest {

    private static final String SAMPLE_RESPONSE = """
            {
              "candidates": [
                {
                  "content": {
                    "parts": [
                      {
                        "text": "{\\"pricePerVolume\\": 16.00, \\"confidence\\": \\"MEDIUM\\", \\"rationale\\": \\"Tome recherché, souvent épuisé.\\"}"
                      }
                    ]
                  }
                }
              ]
            }
            """;

    @Test
    void no_api_key_configured_means_no_call_and_an_empty_result() {
        GeminiMarketPriceAdvisor advisor = new GeminiMarketPriceAdvisor(GeminiClients.withoutKey());

        Optional<AiPriceEstimate> estimate = advisor.estimateMarketPrice("Vinland Saga", "Deluxe", Condition.GOOD);

        assertThat(estimate).isEmpty();
    }

    @Test
    void an_edition_not_given_is_asked_as_such_and_never_as_an_edition_name() {
        ScriptedGeminiTransport transport = new ScriptedGeminiTransport()
                .then(ScriptedGeminiTransport.answer("{\"pricePerVolume\": 3.5, \"confidence\": \"HIGH\"}"));
        GeminiMarketPriceAdvisor advisor = new GeminiMarketPriceAdvisor(
                GeminiClients.scripted(transport, new InMemoryAiResponseCache()));

        advisor.estimateMarketPrice("Naruto", ListingItem.EDITION_INCONNUE, Condition.GOOD);
        advisor.estimateMarketPrice("Naruto", "Perfect Edition", Condition.GOOD);

        assertThat(transport.prompts().get(0)).contains("édition non précisée").doesNotContain("Édition inconnue");
        assertThat(transport.prompts().get(1)).contains("édition \"Perfect Edition\"");
    }

    @Test
    void parses_a_generate_content_response_into_a_price_estimate() throws Exception {
        GeminiMarketPriceAdvisor advisor = new GeminiMarketPriceAdvisor(GeminiClients.withoutKey());

        Optional<AiPriceEstimate> estimate = advisor.parseEstimate(SAMPLE_RESPONSE);

        assertThat(estimate).isPresent();
        assertThat(estimate.get().pricePerVolume()).isEqualByComparingTo(new BigDecimal("16.00"));
        assertThat(estimate.get().confidence()).isEqualTo(ConfidenceLevel.MEDIUM);
        assertThat(estimate.get().rationale()).contains("recherché");
    }

    @Test
    void a_null_price_never_invents_a_figure() throws Exception {
        GeminiMarketPriceAdvisor advisor = new GeminiMarketPriceAdvisor(GeminiClients.withoutKey());

        Optional<AiPriceEstimate> estimate = advisor.parseEstimate("""
                {
                  "candidates": [
                    { "content": { "parts": [ { "text": "{\\"pricePerVolume\\": null, \\"confidence\\": \\"LOW\\"}" } ] } }
                  ]
                }
                """);

        // The intent of the test does not change - no figure is invented - but an "I do not
        // know" is an ANSWER, which the prompt explicitly asks the model to give. Returning it
        // empty confused it with a failure (quota, network, missing key), so it could not be
        // memorised: the same question went to the provider again on every analysis.
        assertThat(estimate).hasValueSatisfying(reponse -> {
            assertThat(reponse.pricePerVolume()).isNull();
            assertThat(reponse.confidence()).isEqualTo(ConfidenceLevel.LOW);
        });
    }

    @Test
    void an_unparseable_or_empty_response_yields_an_empty_result_never_an_exception() throws Exception {
        GeminiMarketPriceAdvisor advisor = new GeminiMarketPriceAdvisor(GeminiClients.withoutKey());

        assertThat(advisor.parseEstimate("""
                { "candidates": [] }
                """)).isEmpty();
    }
}
