package com.iozycore.manga.infrastructure.deals.gemini;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.iozycore.manga.domain.deals.AiEditionAdvisor;
import com.iozycore.manga.domain.deals.ConfidenceLevel;
import com.iozycore.manga.domain.deals.EditionSuggestion;
import com.iozycore.manga.domain.EditionTier;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.Duration;
import java.util.Optional;
import com.iozycore.core.gemini.AiCachePolicy;
import com.iozycore.core.gemini.GeminiClient;
import com.iozycore.core.gemini.GeminiRequests;

/**
 * Calls the Google Gemini API (ai.google.dev - genuinely free tier for
 * Flash/Flash-Lite models, no billing required, see project memory) to
 * draft {@link EditionSuggestion}s. Self-disabled (never calls out, always
 * returns empty) when {@code gemini.api-key} is blank - same convention as
 * {@code IgdbMetadataProvider}/{@code GoogleBooksHttpClient}: an absent key
 * simply means this capability is off, never an error surfaced to the user.
 */
@Component
public class GeminiEditionAdvisor implements AiEditionAdvisor {

    private static final String PROMPT_TEMPLATE = """
            Tu es un expert des éditions françaises de mangas. Pour la série "%s", édition "%s", \
            réponds UNIQUEMENT avec un objet JSON (aucun texte autour) avec exactement ces clés :
            {
              "totalVolumes": <nombre entier de tomes au total dans cette édition, ou null si tu ne sais pas>,
              "publisher": "<éditeur français, ou null>",
              "retailPriceNewPerVolume": <prix neuf éditeur en euros par tome, nombre, ou null>,
              "outOfPrint": <true si l'édition est épuisée/arrêtée, false si toujours éditée, null si tu ne sais pas>,
              "betterEditionAnnounced": <true si une meilleure édition de cette série a été annoncée depuis, sinon false, null si tu ne sais pas>,
              "betterEditionNote": "<courte précision si betterEditionAnnounced est true, sinon null>",
              "editionTier": "<une valeur parmi STANDARD, DELUXE, PRESTIGE, PERFECT, COLLECTOR, INTEGRAL, OTHER, ou null>",
              "confidence": "<HIGH, MEDIUM ou LOW - ton niveau de confiance global sur cette réponse>",
              "rationale": "<1-2 phrases en français expliquant l'estimation et ses limites>"
            }
            Règle impérative : ne JAMAIS inventer un chiffre plausible. Mets null pour tout champ dont tu n'es \
            pas raisonnablement certain plutôt que de deviner - une valeur absente est bien plus utile qu'une \
            valeur fausse ici.""";

    /**
     * An edition sheet only depends on the series and the edition: one answer for all
     * accounts, kept 90 days (an edition can go out of print or get a new one).
     */
    static final AiCachePolicy CACHE = AiCachePolicy.shared("EDITION_SHEET", 1, Duration.ofDays(90));

    private final GeminiClient gemini;
    private final ObjectMapper objectMapper = new ObjectMapper();

    public GeminiEditionAdvisor(GeminiClient gemini) {
        this.gemini = gemini;
    }

    @Override
    public Optional<EditionSuggestion> suggestReferenceData(String seriesTitle, String editionName) {
        return gemini.ask(CACHE, PROMPT_TEMPLATE.formatted(seriesTitle, editionName), this::readSuggestion)
                .optional();
    }

    @Override
    public Optional<EditionSuggestion> suggestFreshReferenceData(String seriesTitle, String editionName) {
        // No cache policy: the answer is asked again, and not stored over the shared sheet.
        return gemini.ask(null, PROMPT_TEMPLATE.formatted(seriesTitle, editionName), this::readSuggestion)
                .optional();
    }

    /** Package-private for direct unit testing with a canned response body, bypassing HTTP. */
    Optional<EditionSuggestion> parseSuggestion(String generateContentResponseBody) throws Exception {
        return readSuggestion(GeminiRequests.extractText(objectMapper, generateContentResponseBody));
    }

    /** The model's text (the JSON object it was asked for) as a suggestion. */
    Optional<EditionSuggestion> readSuggestion(String content) throws Exception {
        if (content == null || content.isBlank()) {
            return Optional.empty();
        }

        JsonNode json = objectMapper.readTree(content);
        ConfidenceLevel confidence = parseEnum(ConfidenceLevel.class, json.path("confidence").asText(null), ConfidenceLevel.LOW);
        EditionTier tier = parseEnum(EditionTier.class, json.path("editionTier").asText(null), null);

        return Optional.of(new EditionSuggestion(
                tier,
                textOrNull(json, "publisher"),
                intOrNull(json, "totalVolumes"),
                decimalOrNull(json, "retailPriceNewPerVolume"),
                boolOrNull(json, "outOfPrint"),
                boolOrNull(json, "betterEditionAnnounced"),
                textOrNull(json, "betterEditionNote"),
                confidence,
                textOrNull(json, "rationale")));
    }

    private static String textOrNull(JsonNode node, String field) {
        JsonNode value = node.path(field);
        return value.isNull() || value.isMissingNode() ? null : value.asText(null);
    }

    private static Integer intOrNull(JsonNode node, String field) {
        JsonNode value = node.path(field);
        return value.isNull() || value.isMissingNode() || !value.isNumber() ? null : value.asInt();
    }

    private static BigDecimal decimalOrNull(JsonNode node, String field) {
        JsonNode value = node.path(field);
        return value.isNull() || value.isMissingNode() || !value.isNumber() ? null : BigDecimal.valueOf(value.asDouble());
    }

    private static Boolean boolOrNull(JsonNode node, String field) {
        JsonNode value = node.path(field);
        return value.isNull() || value.isMissingNode() || !value.isBoolean() ? null : value.asBoolean();
    }

    private static <E extends Enum<E>> E parseEnum(Class<E> enumType, String value, E fallbackWhenBlankOrInvalid) {
        if (value == null || value.isBlank()) {
            return fallbackWhenBlankOrInvalid;
        }
        try {
            return Enum.valueOf(enumType, value.trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            return fallbackWhenBlankOrInvalid;
        }
    }
}
