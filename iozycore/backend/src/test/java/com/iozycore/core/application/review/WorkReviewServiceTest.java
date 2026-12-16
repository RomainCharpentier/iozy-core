package com.iozycore.core.application.review;

import com.iozycore.core.domain.catalog.Entity;
import com.iozycore.core.domain.catalog.EntityTypeFixtures;
import com.iozycore.core.testing.GeminiClients;
import com.iozycore.core.testing.InMemoryAiResponseCache;
import com.iozycore.core.testing.InMemoryEntityRepository;
import com.iozycore.core.testing.InMemoryEntityTypeRepository;
import com.iozycore.core.testing.ScriptedGeminiTransport;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static com.iozycore.core.testing.ScriptedGeminiTransport.answer;
import static com.iozycore.core.testing.ScriptedGeminiTransport.status;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** A work typed by hand: kept whatever the model says, confirmed only when it is sure. */
class WorkReviewServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-16T10:00:00Z");

    private final InMemoryEntityRepository entities = new InMemoryEntityRepository();
    private final ScriptedGeminiTransport model = new ScriptedGeminiTransport();
    private final Reviews reviews = new Reviews();
    private final WorkReviewService service = new WorkReviewService(reviews, entities,
            new InMemoryEntityTypeRepository(EntityTypeFixtures.MANGA),
            GeminiClients.scripted(model, new InMemoryAiResponseCache()));

    private UUID typed(String title, Map<String, Object> attributes) {
        Entity work = Entity.create(EntityTypeFixtures.MANGA.id(), title);
        work.mergeAttributes(attributes);
        entities.save(work);
        service.submit(work.id(), attributes);
        return work.id();
    }

    @Test
    void a_work_the_model_knows_is_no_longer_to_check() {
        UUID id = typed("Sanctuary", Map.of("releaseDate", "1990-06"));
        assertThat(service.isPending(id)).isTrue();
        assertThat(entities.findById(id).orElseThrow().champsSaisis()).containsExactly("releaseDate");

        model.then(answer("{\"valide\": true, \"doute\": null}"));
        service.run(NOW);

        assertThat(service.isPending(id)).isFalse();
        assertThat(model.prompts()).singleElement().asString().contains("Sanctuary", "1990-06");
    }

    @Test
    void a_doubt_is_kept_for_the_administrator_and_not_asked_again() {
        UUID id = typed("Sanctuari", Map.of());
        model.then(answer("{\"valide\": false, \"doute\": \"Titre inconnu.\"}"));
        service.run(NOW);
        service.run(NOW.plusSeconds(86_400));

        assertThat(model.sends()).isEqualTo(1);
        assertThat(service.toCheck()).singleElement().satisfies(line -> assertThat(line.doubt()).isEqualTo("Titre inconnu."));

        service.confirm(id);
        assertThat(service.toCheck()).isEmpty();
    }

    @Test
    void a_silent_model_keeps_the_work_to_check_and_is_asked_again_hours_later() {
        UUID id = typed("Sanctuary", Map.of());
        typed("Akira", Map.of());
        model.then(status(429));
        service.run(NOW);
        int refused = model.sends();
        service.run(NOW.plusSeconds(60));

        // Not even for the other work: the quota serves other screens too.
        assertThat(model.sends()).isEqualTo(refused);
        assertThat(service.isPending(id)).isTrue();
        assertThat(service.toCheck()).allSatisfy(line -> assertThat(line.doubt()).isNull());
        model.then(answer("{\"valide\": true}"));
        service.run(NOW.plus(WorkReviewService.ASK_AGAIN_AFTER).plusSeconds(120));
        assertThat(service.toCheck()).isEmpty();
    }

    @Test
    void an_unreadable_date_or_address_is_refused() {
        WorkReviewService.requireReadable(Map.of("releaseDate", "2026-12", "coverImageUrl", "https://images.example/a.jpg"));
        for (Map<String, Object> wrong : List.<Map<String, Object>>of(Map.of("releaseDate", "1990"),
                Map.of("releaseDate", 1990), Map.of("coverImageUrl", "javascript:alert(1)"),
                Map.of("coverImageUrl", "images/a.jpg"))) {
            assertThatThrownBy(() -> WorkReviewService.requireReadable(wrong)).isInstanceOf(IllegalArgumentException.class);
        }
    }

    private static final class Reviews implements WorkReviewStore {
        private record Line(Instant createdAt, Instant askedAt, String doubt) {
        }

        private final Map<UUID, Line> lines = new LinkedHashMap<>();

        @Override
        public void add(UUID entityId, Instant now) {
            lines.putIfAbsent(entityId, new Line(now, null, null));
        }

        @Override
        public boolean isPending(UUID entityId) {
            return lines.containsKey(entityId);
        }

        @Override
        public List<Pending> pending() {
            return lines.entrySet().stream()
                    .map(e -> new Pending(e.getKey(), e.getValue().createdAt(), e.getValue().doubt())).toList();
        }

        @Override
        public List<UUID> toAsk(Instant askedBefore, int limit) {
            List<UUID> ids = new ArrayList<>();
            lines.forEach((id, line) -> {
                if (line.doubt() == null && (line.askedAt() == null || line.askedAt().isBefore(askedBefore))) {
                    ids.add(id);
                }
            });
            return ids.stream().limit(limit).toList();
        }

        @Override
        public void asked(UUID entityId, Instant now, String doubt) {
            lines.computeIfPresent(entityId, (id, line) -> new Line(line.createdAt(), now, doubt));
        }

        @Override
        public void confirm(UUID entityId) {
            lines.remove(entityId);
        }
    }
}
