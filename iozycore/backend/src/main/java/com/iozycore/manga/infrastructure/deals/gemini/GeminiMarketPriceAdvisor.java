package com.iozycore.manga.infrastructure.deals.gemini;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import com.iozycore.manga.domain.deals.AiMarketPriceAdvisor;
import com.iozycore.manga.domain.deals.AiPriceEstimate;
import com.iozycore.manga.domain.deals.Condition;
import com.iozycore.manga.domain.deals.ConfidenceLevel;
import com.iozycore.manga.domain.deals.ListingItem;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.Optional;
import com.iozycore.core.gemini.GeminiClient;
import com.iozycore.core.gemini.GeminiRequests;

/**
 * Calls the Google Gemini API to estimate a current second-hand per-volume
 * market price, for use only when no real {@link
 * com.iozycore.manga.domain.deals.MarketPriceObservation} exists yet (see
 * {@link AiMarketPriceAdvisor}). Self-disabled (never calls out, always
 * returns empty) when {@code gemini.api-key} is blank - same convention as
 * {@link GeminiEditionAdvisor}.
 */
@Component
public class GeminiMarketPriceAdvisor implements AiMarketPriceAdvisor {

    private static final String PROMPT_TEMPLATE = """
            Tu es un expert du marché de l'occasion des mangas en France (Vinted, Leboncoin, forums de collectionneurs). \
            Pour la série "%s", %s, un tome en état "%s" (échelle interne, du plus proche du neuf au plus abîmé : \
            MINT_SEALED, LIKE_NEW, VERY_GOOD, GOOD, ACCEPTABLE, VISIBLE_DEFECTS), réponds UNIQUEMENT avec un objet JSON \
            (aucun texte autour) avec exactement ces clés :
            {
              "pricePerVolume": <prix de revente d'occasion réaliste en euros pour UN tome dans cet état précis, nombre, ou null si tu ne sais pas>,
              "confidence": "<HIGH, MEDIUM ou LOW - ton niveau de confiance global sur cette estimation>",
              "rationale": "<1-2 phrases en français expliquant l'estimation (rareté, popularité, épuisement...) et ses limites>"
            }
            Règle impérative : ne JAMAIS inventer un chiffre plausible. Mets null pour pricePerVolume si tu n'es pas \
            raisonnablement certain plutôt que de deviner - une valeur absente est bien plus utile qu'une valeur fausse ici.""";

    /** Told as an edition name, "Édition inconnue" made the model answer "I do not know" for any series. */
    private static final String EDITION_NOT_GIVEN = "édition non précisée par l'annonce (retiens l'édition "
            + "française courante, sauf si le titre en nomme une)";

    private final GeminiClient gemini;
    private final ObjectMapper objectMapper = GeminiRequests.ANSWER_MAPPER;

    public GeminiMarketPriceAdvisor(GeminiClient gemini) {
        this.gemini = gemini;
    }

    /**
     * No cache policy here: the purchase analysis already keeps these answers in its own
     * table ({@code ai_price_estimate_cache}, V23), keyed on the series, the edition and the
     * condition. A second cache in front would only keep the same answer twice.
     */
    @Override
    public Optional<AiPriceEstimate> estimateMarketPrice(String seriesTitle, String editionName, Condition condition) {
        String edition = ListingItem.EDITION_INCONNUE.equalsIgnoreCase(editionName)
                ? EDITION_NOT_GIVEN : "édition \"%s\"".formatted(editionName);
        return gemini.ask(null, PROMPT_TEMPLATE.formatted(seriesTitle, edition, condition.name()),
                this::readEstimate).optional();
    }

    /** Package-private for direct unit testing with a canned response body, bypassing HTTP. */
    Optional<AiPriceEstimate> parseEstimate(String generateContentResponseBody) throws Exception {
        return readEstimate(GeminiRequests.extractText(objectMapper, generateContentResponseBody));
    }

    /** The model's text (the JSON object it was asked for) as an estimate. */
    Optional<AiPriceEstimate> readEstimate(String content) throws Exception {
        if (content == null || content.isBlank()) {
            return Optional.empty();
        }

        JsonNode json = objectMapper.readTree(content);
        JsonNode priceNode = json.path("pricePerVolume");
        ConfidenceLevel confidence = parseEnum(json.path("confidence").asString(null), ConfidenceLevel.LOW);
        String rationale = json.path("rationale").isMissingNode() || json.path("rationale").isNull()
                ? null : json.path("rationale").asString(null);

        if (priceNode.isNull() || priceNode.isMissingNode() || !priceNode.isNumber()) {
            // Never guess: no usable price announced by the model -> no number, and
            // above all not a 0 EUR. But this is an ANSWER, not an absence of answer: the prompt
            // explicitly asks for this "I do not know". Returning empty confused it with an
            // outage (quota, network, missing key), so it could not be remembered - and the same
            // question went to the provider again at each analysis.
            return Optional.of(new AiPriceEstimate(null, confidence, rationale));
        }

        return Optional.of(new AiPriceEstimate(BigDecimal.valueOf(priceNode.asDouble()), confidence, rationale));
    }

    private static ConfidenceLevel parseEnum(String value, ConfidenceLevel fallbackWhenBlankOrInvalid) {
        if (value == null || value.isBlank()) {
            return fallbackWhenBlankOrInvalid;
        }
        try {
            return ConfidenceLevel.valueOf(value.trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            return fallbackWhenBlankOrInvalid;
        }
    }
}
