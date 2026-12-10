package com.iozycore.core.application.work;

import com.iozycore.core.application.insights.CollectorIntentions;
import com.iozycore.core.application.insights.ReleaseCalendarService;
import com.iozycore.core.domain.catalog.Entity;
import com.iozycore.core.domain.catalog.EntityTypeFixtures;
import com.iozycore.core.testing.GeminiClients;
import com.iozycore.core.testing.InMemoryAiResponseCache;
import com.iozycore.core.testing.InMemoryEntityRepository;
import com.iozycore.core.testing.InMemoryEntityTypeRepository;
import com.iozycore.core.testing.InMemoryFollowedWorkRepository;
import com.iozycore.core.testing.InMemoryOwnershipRepository;
import com.iozycore.core.testing.InMemoryWishlistEntryRepository;
import com.iozycore.core.testing.InMemoryWorkCollectorStatusRepository;
import com.iozycore.core.testing.InMemoryWorkElementExclusionRepository;
import com.iozycore.core.testing.ScriptedGeminiTransport;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * What a work is about: asked once, then read from the cache, and the answer
 * says when it was written. No Mockito, no network.
 */
class WorkStoryServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-04T10:00:00Z");

    private final InMemoryEntityRepository entities = new InMemoryEntityRepository();
    private final InMemoryEntityTypeRepository types = new InMemoryEntityTypeRepository(
            EntityTypeFixtures.MANGA, EntityTypeFixtures.BOARD_GAME);
    private final InMemoryOwnershipRepository ownerships = new InMemoryOwnershipRepository();
    private final InMemoryWishlistEntryRepository wishes = new InMemoryWishlistEntryRepository();
    private final InMemoryWorkCollectorStatusRepository statuses = new InMemoryWorkCollectorStatusRepository();
    private final WorkReadModel works = new WorkReadModel(entities, types, ownerships, wishes, statuses,
            new InMemoryWorkElementExclusionRepository(),
            new ReleaseCalendarService(types, entities, ownerships, wishes, new InMemoryFollowedWorkRepository(),
                    CollectorIntentions.stored(statuses), List.of()),
            List.of(), Clock.fixed(NOW, ZoneOffset.UTC));
    private final ScriptedGeminiTransport gemini = new ScriptedGeminiTransport();
    private final WorkStoryService service = new WorkStoryService(works, types,
            GeminiClients.scripted(gemini, new InMemoryAiResponseCache(), UUID::randomUUID,
                    Clock.fixed(NOW, ZoneOffset.UTC)));

    @Test
    void a_work_asked_twice_reaches_gemini_once_and_the_second_answer_says_when_it_was_written() {
        Entity game = entities.save(Entity.create(EntityTypeFixtures.BOARD_GAME.id(), "Ark Nova"));
        gemini.then(ScriptedGeminiTransport.answer(
                "{\"connue\": true, \"resume\": \"Un zoo à bâtir.\", \"jusquIci\": null}"));

        WorkStoryService.Story first = service.story(game.id());
        WorkStoryService.Story second = service.story(game.id());

        assertThat(gemini.sends()).isEqualTo(1);
        // A few plain sentences: the model is asked to think little, thinking is billed as output.
        assertThat(gemini.thinkingLevels()).containsExactly("low");
        assertThat(first.summary()).isEqualTo("Un zoo à bâtir.");
        assertThat(first.cachedAt()).isNull();
        assertThat(second.summary()).isEqualTo("Un zoo à bâtir.");
        assertThat(second.cachedAt()).isEqualTo(NOW);
    }

    @Test
    void an_overloaded_model_says_so_and_the_next_visit_asks_again() {
        Entity game = entities.save(Entity.create(EntityTypeFixtures.BOARD_GAME.id(), "Ark Nova"));
        gemini.then(ScriptedGeminiTransport.status(503))
                .then(ScriptedGeminiTransport.answer("{\"connue\": false, \"resume\": \"\", \"jusquIci\": null}"));

        WorkStoryService.Story failed = service.story(game.id());
        WorkStoryService.Story unknown = service.story(game.id());

        assertThat(failed.note()).contains("réessaie plus tard");
        assertThat(unknown.note()).isEqualTo("Pas de résumé fiable pour cette œuvre.");
        assertThat(gemini.sends()).isEqualTo(2);
    }

    @Test
    void without_a_key_the_story_says_why() {
        Entity game = entities.save(Entity.create(EntityTypeFixtures.BOARD_GAME.id(), "Ark Nova"));
        WorkStoryService off = new WorkStoryService(works, types, GeminiClients.withoutKey());

        assertThat(off.story(game.id()).note()).contains("clé Gemini");
    }
}
