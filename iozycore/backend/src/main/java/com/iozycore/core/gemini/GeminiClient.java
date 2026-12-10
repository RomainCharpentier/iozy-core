package com.iozycore.core.gemini;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.iozycore.core.domain.shared.DefaultOwner;
import com.iozycore.core.infrastructure.multitenance.ProprietaireCourant;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.text.Normalizer;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.HexFormat;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.UUID;
import java.util.function.Supplier;

/**
 * The one way to ask Gemini a question, with a long-lived cache in front.
 *
 * <h2>Same input, same answer</h2>
 * Most questions the app asks have a fixed input: an edition sheet for a series
 * and an edition, the summary of a work up to a volume, the reading of a set of
 * photos. Asked twice, they cost the free-tier quota twice for the same answer.
 * With an {@link AiCachePolicy}, the answer is stored in PostgreSQL under a key
 * built from the kind, the prompt version, the model and the normalised input
 * (prompt text and image bytes), and reused until it expires.
 *
 * <h2>Only answers are stored</h2>
 * A refusal (429 quota, 503 overload, any other status), a network error or a
 * text the caller cannot read leaves nothing behind: the next call asks again.
 * The caller's {@link AnswerReader} decides what a usable answer is; "I do not
 * know" is one, when the prompt asks the model to say it.
 *
 * <h2>Per account when the input is private</h2>
 * A per-account policy stores the answer with the account's id and reads only
 * this account's rows. Without a known account, it does not use the cache.
 *
 * <h2>The cache is never needed</h2>
 * A cache that fails to read or write is logged and skipped: the question goes
 * to the model as if there were no cache.
 */
@Component
public class GeminiClient {

    private static final Logger log = LoggerFactory.getLogger(GeminiClient.class);
    private static final Duration TEXT_TIMEOUT = Duration.ofSeconds(20);

    /**
     * The lowest thinking level every current Gemini model accepts ("minimal" is refused by
     * some). Thinking is billed as output: for a few plain sentences it is most of the cost.
     */
    static final String LOW_THINKING = "low";

    /** Reads the model's text into a value; empty when the text is not a usable answer. */
    @FunctionalInterface
    public interface AnswerReader<T> {
        Optional<T> read(String modelText) throws Exception;
    }

    /** The key and the models; a blank key turns the client off. */
    public record Settings(String apiKey, String model, String fallbackModel) {
    }

    private final Settings settings;
    private final GeminiTransport transport;
    private final AiResponseCache cache;
    private final Supplier<UUID> currentOwner;
    private final Clock clock;
    private final ObjectMapper objectMapper = new ObjectMapper();

    @Autowired
    public GeminiClient(@Value("${gemini.api-key:}") String apiKey,
                        @Value("${gemini.model:}") String model,
                        @Value("${gemini.fallback-model:}") String fallbackModel,
                        GeminiTransport transport, AiResponseCache cache, ProprietaireCourant owner) {
        this(new Settings(apiKey, model, fallbackModel), transport, cache, owner::resolveCurrentTenantIdentifier,
                Clock.systemUTC());
    }

    public GeminiClient(Settings settings, GeminiTransport transport, AiResponseCache cache,
                        Supplier<UUID> currentOwner, Clock clock) {
        this.settings = settings;
        this.transport = transport;
        this.cache = cache;
        this.currentOwner = currentOwner;
        this.clock = clock;
    }

    public boolean isConfigured() {
        return settings.apiKey() != null && !settings.apiKey().isBlank();
    }

    /** The main model, as it is named in the cache and in the logs. */
    public String model() {
        return GeminiRequests.effectiveModel(settings.model());
    }

    /** A text question, 20 seconds at most. {@code policy} null: never cached. */
    public <T> AiAnswer<T> ask(AiCachePolicy policy, String prompt, AnswerReader<T> reader) {
        return ask(policy, prompt, List.of(), null, TEXT_TIMEOUT, reader);
    }

    /** A short text question: the model thinks little before it writes, which costs fewer tokens. */
    public <T> AiAnswer<T> askBriefly(AiCachePolicy policy, String prompt, AnswerReader<T> reader) {
        return ask(policy, prompt, List.of(), LOW_THINKING, TEXT_TIMEOUT, reader);
    }

    /** A question with images in front of the prompt. {@code policy} null: never cached. */
    public <T> AiAnswer<T> ask(AiCachePolicy policy, String prompt, List<GeminiRequests.InlineImage> images,
                               Duration timeout, AnswerReader<T> reader) {
        return ask(policy, prompt, images, null, timeout, reader);
    }

    private <T> AiAnswer<T> ask(AiCachePolicy policy, String prompt, List<GeminiRequests.InlineImage> images,
                                String thinkingLevel, Duration timeout, AnswerReader<T> reader) {
        if (!isConfigured()) {
            return AiAnswer.failed(AiAnswer.NOT_CONFIGURED);
        }
        Scope scope = scopeOf(policy);
        String key = scope == null ? null : cacheKey(policy, model(), scope.ownerId(), prompt, images);
        if (key != null) {
            Optional<AiAnswer<T>> known = fromCache(key, scope.ownerId(), reader);
            if (known.isPresent()) {
                return known.get();
            }
        }
        try {
            GeminiTransport.Reply reply = transport.send(settings.apiKey(), settings.model(),
                    settings.fallbackModel(), prompt, images, thinkingLevel, timeout);
            if (reply.status() != 200) {
                log.warn("Gemini ({}) answered {}{}: {}", model(), reply.status(), kindOf(policy),
                        GeminiRequests.snippet(reply.body()));
                return AiAnswer.failed(reply.status());
            }
            String text = GeminiRequests.extractText(objectMapper, reply.body());
            Optional<T> value = text == null || text.isBlank() ? Optional.empty() : reader.read(text);
            if (value.isEmpty()) {
                log.warn("Gemini ({}) gave no usable answer{}", model(), kindOf(policy));
                return AiAnswer.failed(AiAnswer.FAILED);
            }
            if (key != null) {
                remember(key, scope.ownerId(), policy, text);
            }
            return AiAnswer.fresh(value.get());
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return AiAnswer.failed(AiAnswer.FAILED);
        } catch (Exception e) {
            // Never the request in the logs: it may carry images.
            log.warn("Call to Gemini failed{}: {}", kindOf(policy), e.getClass().getSimpleName());
            return AiAnswer.failed(AiAnswer.FAILED);
        }
    }

    /** Where an answer may be stored: shared (owner null), this account, or nowhere (null). */
    private record Scope(UUID ownerId) {
    }

    private Scope scopeOf(AiCachePolicy policy) {
        if (policy == null) {
            return null;
        }
        if (!policy.perAccount()) {
            return new Scope(null);
        }
        UUID owner = currentOwner.get();
        return owner == null || DefaultOwner.PERSONNE.equals(owner) ? null : new Scope(owner);
    }

    private <T> Optional<AiAnswer<T>> fromCache(String key, UUID ownerId, AnswerReader<T> reader) {
        try {
            Optional<AiResponseCache.Entry> entry = cache.find(key, ownerId, clock.instant());
            if (entry.isEmpty()) {
                return Optional.empty();
            }
            // An answer the current reader cannot read any more is asked again, not shown.
            return reader.read(entry.get().answer()).map(value -> AiAnswer.cached(value, entry.get().createdAt()));
        } catch (Exception e) {
            log.warn("The AI answer cache could not be read: {}", e.getClass().getSimpleName());
            return Optional.empty();
        }
    }

    private void remember(String key, UUID ownerId, AiCachePolicy policy, String text) {
        Instant now = clock.instant();
        try {
            cache.store(key, ownerId, policy.kind(), model(), policy.promptVersion(), text, now,
                    now.plus(policy.ttl()));
        } catch (RuntimeException e) {
            log.warn("The AI answer cache could not be written: {}", e.getClass().getSimpleName());
        }
    }

    private static String kindOf(AiCachePolicy policy) {
        return policy == null ? "" : " to " + policy.kind();
    }

    /**
     * SHA-256 of what makes the answer: kind, prompt version, model, scope, the
     * prompt with case, Unicode form and spacing made uniform, and each image.
     */
    static String cacheKey(AiCachePolicy policy, String model, UUID ownerId, String prompt,
                           List<GeminiRequests.InlineImage> images) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            String head = policy.kind() + "\n" + policy.promptVersion() + "\n" + model + "\n"
                    + (ownerId == null ? "shared" : ownerId) + "\n" + normalized(prompt) + "\n";
            digest.update(head.getBytes(StandardCharsets.UTF_8));
            for (GeminiRequests.InlineImage image : images) {
                digest.update((image.mediaType() + "\n").getBytes(StandardCharsets.UTF_8));
                digest.update(MessageDigest.getInstance("SHA-256").digest(image.bytes()));
            }
            return HexFormat.of().formatHex(digest.digest());
        } catch (java.security.NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

    static String normalized(String text) {
        return Normalizer.normalize(text == null ? "" : text, Normalizer.Form.NFC)
                .toLowerCase(Locale.ROOT).replaceAll("\\s+", " ").trim();
    }
}
