package com.iozycore.core.application.review;

import com.iozycore.core.gemini.GeminiRequests;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import com.iozycore.core.domain.catalog.Entity;
import com.iozycore.core.domain.catalog.EntityRepository;
import com.iozycore.core.domain.catalog.EntityType;
import com.iozycore.core.domain.catalog.EntityTypeRepository;
import com.iozycore.core.domain.insights.ReleaseDate;
import com.iozycore.core.gemini.AiAnswer;
import com.iozycore.core.gemini.AiCachePolicy;
import com.iozycore.core.gemini.GeminiClient;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.net.URI;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

/**
 * A work that no source knows, typed by hand: anyone may add it, and it is kept whatever happens.
 * It stays "to check" until a language model recognizes it, or an administrator says it is right.
 *
 * <p>The question is asked in the background: the add never waits for the model, nor fails with it.
 */
@Service
@RequiredArgsConstructor
public class WorkReviewService {

    private static final Logger log = LoggerFactory.getLogger(WorkReviewService.class);

    static final int PER_RUN = 5;
    static final Duration ASK_AGAIN_AFTER = Duration.ofHours(6);
    /** After a silence (often the quota of the day), nothing is asked for a while: the key serves other screens too. */
    static final Duration PAUSE = Duration.ofHours(1);
    static final int MAX_DOUBT = 300;

    static final AiCachePolicy CACHE = AiCachePolicy.shared("WORK_REVIEW", 1, Duration.ofDays(30));

    static final String PROMPT = """
            Un collectionneur a ajouté à la main cette fiche à un catalogue.
            Titre : « %s ». Catégorie : « %s ». Date de sortie : %s.
            Vérifie-la de mémoire. Réponds uniquement par cet objet JSON, sans rien autour :
            {"valide": <true ou false>, "doute": <"<texte>" ou null>}
            - « valide » : true seulement si tu connais ce titre dans cette catégorie et si la date, quand elle est \
            donnée, est juste à un an près. Si tu ne le connais pas ou si tu hésites : false, ne devine jamais.
            - « doute » : null si valide. Sinon une phrase courte en français qui dit ce qui ne va pas.
            """;

    private final WorkReviewStore reviews;
    private final EntityRepository entities;
    private final EntityTypeRepository entityTypes;
    private final GeminiClient gemini;
    private final ObjectMapper objectMapper = GeminiRequests.ANSWER_MAPPER;
    private volatile Instant pausedUntil = Instant.MIN;

    /** @param doubt why the model doubts; null while it has not answered */
    public record ToCheck(Entity work, Instant createdAt, String doubt) {
    }

    /** What a person types goes to every account: an unreadable date or address is refused before anything is written. */
    public static void requireReadable(Map<String, Object> typed) {
        Object date = typed.get("releaseDate");
        if (date != null && ReleaseDate.parse(date).isEmpty()) {
            throw new IllegalArgumentException("La date de sortie n'est pas lisible : il faut un jour ou un mois.");
        }
        Object cover = typed.get("coverImageUrl");
        if (cover != null && !isWebAddress(cover)) {
            throw new IllegalArgumentException("L'adresse de l'image doit commencer par https:// ou http://.");
        }
    }

    private static boolean isWebAddress(Object value) {
        try {
            URI address = URI.create(value.toString().trim());
            return address.getHost() != null && ("https".equalsIgnoreCase(address.getScheme()) || "http".equalsIgnoreCase(address.getScheme()));
        } catch (IllegalArgumentException e) {
            return false;
        }
    }

    /** The work was just created by hand: its fields are marked as typed, and it waits for a check. */
    @Transactional
    public void submit(UUID entityId, Map<String, Object> typed) {
        entities.findById(entityId).ifPresent(work -> {
            work.marquerSaisis(typed.keySet());
            entities.save(work);
            reviews.add(entityId, Instant.now());
        });
    }

    public boolean isPending(UUID entityId) {
        return reviews.isPending(entityId);
    }

    public List<ToCheck> toCheck() {
        return reviews.pending().stream()
                .flatMap(line -> entities.findById(line.entityId()).stream()
                        .map(work -> new ToCheck(work, line.createdAt(), line.doubt())))
                .toList();
    }

    /** An administrator says the work is right. */
    public void confirm(UUID entityId) {
        reviews.confirm(entityId);
    }

    @Scheduled(initialDelayString = "${iozycore.work-review.initial-delay-ms:60000}",
               fixedDelayString = "${iozycore.work-review.every-ms:60000}")
    public void scheduled() {
        try {
            run(Instant.now());
        } catch (RuntimeException e) {
            log.warn("The check of the works typed by hand failed: {}", e.toString());
        }
    }

    /** Asks about the works without an answer. A silent model stops the run; the rest waits for a later one. */
    void run(Instant now) {
        if (!gemini.isConfigured() || now.isBefore(pausedUntil)) {
            return;
        }
        for (UUID id : reviews.toAsk(now.minus(ASK_AGAIN_AFTER), PER_RUN)) {
            Optional<Entity> work = entities.findById(id);
            if (work.isEmpty()) {
                continue;
            }
            AiAnswer<Verdict> answer = gemini.askBriefly(CACHE, promptFor(work.get()),
                    text -> read(objectMapper.readTree(text)));
            if (!answer.hasValue()) {
                reviews.asked(id, now, null);
                pausedUntil = now.plus(PAUSE);
                return;
            }
            if (answer.value().valid()) {
                reviews.confirm(id);
            } else {
                reviews.asked(id, now, answer.value().doubt());
            }
        }
    }

    private String promptFor(Entity work) {
        String type = entityTypes.findById(work.entityTypeId()).map(EntityType::label).orElse("œuvre");
        Object date = work.attributes().get("releaseDate");
        return PROMPT.formatted(work.title(), type, date == null ? "non donnée" : date);
    }

    record Verdict(boolean valid, String doubt) {
    }

    /** An answer without a clear "valide" is no answer: the model is asked again later. */
    static Optional<Verdict> read(JsonNode answer) {
        if (!answer.path("valide").isBoolean()) {
            return Optional.empty();
        }
        if (answer.path("valide").asBoolean(false)) {
            return Optional.of(new Verdict(true, null));
        }
        String doubt = answer.path("doute").isString() ? answer.path("doute").asString().trim() : "";
        if (doubt.isEmpty()) {
            doubt = "L'IA ne connaît pas ce titre.";
        }
        return Optional.of(new Verdict(false, doubt.length() > MAX_DOUBT ? doubt.substring(0, MAX_DOUBT - 1) + "…" : doubt));
    }
}
