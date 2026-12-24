package com.iozycore.core.application.home;

import com.iozycore.core.application.insights.CollectorIntentions;
import com.iozycore.core.application.insights.DiscoverySource;
import com.iozycore.core.application.insights.ReleaseCalendarService;
import com.iozycore.core.application.work.WorkReadModel;
import com.iozycore.core.domain.catalog.Entity;
import com.iozycore.core.domain.catalog.EntityType;
import com.iozycore.core.domain.catalog.EntityTypeFixtures;
import com.iozycore.core.domain.insights.DiscoveryCandidate;
import com.iozycore.core.domain.ownership.Ownership;
import com.iozycore.core.domain.ownership.OwnershipCondition;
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
import java.time.LocalDate;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;

/** An idea is shown only when its reason names a work the person has. */
class GuideServiceTest {

    private static final Set<String> COLLECTION = Set.of(
            GuideService.normalized("Monster"), GuideService.normalized("Terraforming Mars"), GuideService.normalized("Go"));

    @Test
    void keeps_a_reason_that_names_a_work_of_the_collection_whatever_its_spelling() {
        assertThat(GuideService.citesAWork("Comme tu as adoré Monster, plonge dans ce suspense.", COLLECTION)).isTrue();
        assertThat(GuideService.citesAWork("Si tu aimes TERRAFORMING-MARS, ce jeu est pour toi.", COLLECTION)).isTrue();
    }

    @Test
    void drops_a_reason_that_names_nothing_of_the_collection() {
        assertThat(GuideService.citesAWork("Non applicable, aucune œuvre similaire.", COLLECTION)).isFalse();
        assertThat(GuideService.citesAWork("", COLLECTION)).isFalse();
        assertThat(GuideService.citesAWork(null, COLLECTION)).isFalse();
    }

    @Test
    void does_not_count_a_title_too_short_to_be_named_on_purpose() {
        // "Go" sits inside many words ("gourmand", "Godzilla"): it proves nothing.
        assertThat(GuideService.citesAWork("Un jeu gourmand en stratégie.", COLLECTION)).isFalse();
    }

    // ------------------------------------------ When the model gives nothing

    @Test
    void without_a_model_the_categories_take_turns_and_known_works_stay_out() {
        GuideService guide = guide(source(EntityTypeFixtures.MANGA, "Pluto", "Monster", "Happy"),
                source(EntityTypeFixtures.BOARD_GAME, "Cascadia"));

        GuideService.Recommendations ideas = guide.withoutModel(
                List.of(EntityTypeFixtures.MANGA, EntityTypeFixtures.BOARD_GAME), COLLECTION, "Rien.");

        assertThat(ideas.items()).extracting(GuideService.Recommendation::title).containsExactly("Pluto", "Cascadia", "Happy");
        assertThat(ideas.ai()).isFalse();
        assertThat(ideas.note()).isNull();
    }

    @Test
    void without_a_model_nor_an_idea_the_note_says_why() {
        GuideService.Recommendations ideas = guide().withoutModel(List.of(EntityTypeFixtures.MANGA), COLLECTION, "Pas de clé.");

        assertThat(ideas.items()).isEmpty();
        assertThat(ideas.note()).isEqualTo("Pas de clé.");
    }

    // ------------------------------------------ One question a day, and a spent limit

    @Test
    void the_same_collection_asks_the_model_once_a_day() {
        ScriptedGeminiTransport gemini = new ScriptedGeminiTransport().then(ScriptedGeminiTransport.answer(
                "{\"recommandations\": [{\"titre\": \"Pluto\", \"type\": \"x\", \"pourquoi\": \"Comme Monster.\"}]}"));
        GuideService guide = guideOwningMonster(gemini);

        guide.recommend();
        guide.recommend();

        assertThat(gemini.sends()).isEqualTo(1);
    }

    @Test
    void a_spent_limit_leaves_the_ideas_of_the_sources() {
        ScriptedGeminiTransport gemini = new ScriptedGeminiTransport().then(ScriptedGeminiTransport.status(429));

        GuideService.Recommendations ideas = guideOwningMonster(gemini, source(EntityTypeFixtures.MANGA, "Pluto")).recommend();
        assertThat(ideas.items()).extracting(GuideService.Recommendation::title).containsExactly("Pluto");
        assertThat(ideas.ai()).isFalse();

        assertThat(guideOwningMonster(gemini).recommend().note()).isEqualTo("Limite du jour atteinte, reviens demain");
    }

    private static GuideService guideOwningMonster(ScriptedGeminiTransport gemini, DiscoverySource... sources) {
        InMemoryEntityRepository entities = new InMemoryEntityRepository();
        InMemoryEntityTypeRepository types = new InMemoryEntityTypeRepository(EntityTypeFixtures.MANGA);
        InMemoryOwnershipRepository ownerships = new InMemoryOwnershipRepository();
        InMemoryWishlistEntryRepository wishes = new InMemoryWishlistEntryRepository();
        InMemoryWorkCollectorStatusRepository statuses = new InMemoryWorkCollectorStatusRepository();
        Entity monster = entities.save(Entity.create(EntityTypeFixtures.MANGA.id(), "Monster"));
        ownerships.save(Ownership.acquire(monster.id(), null, OwnershipCondition.NEW, LocalDate.now(), null));
        WorkReadModel works = new WorkReadModel(entities, types, ownerships, wishes, statuses,
                new InMemoryWorkElementExclusionRepository(),
                new ReleaseCalendarService(types, entities, ownerships, wishes, new InMemoryFollowedWorkRepository(),
                        CollectorIntentions.stored(statuses), List.of()),
                List.of(), "Europe/Paris");
        UUID owner = UUID.randomUUID();
        return new GuideService(works, types, null, null,
                GeminiClients.scripted(gemini, new InMemoryAiResponseCache(), () -> owner, Clock.systemUTC()),
                List.of(sources));
    }

    private static GuideService guide(DiscoverySource... sources) {
        return new GuideService(null, null, null, null, null, List.of(sources));
    }

    private static DiscoverySource source(EntityType covered, String... titles) {
        return new DiscoverySource() {
            @Override
            public boolean supports(EntityType type) {
                return type.id().equals(covered.id());
            }

            @Override
            public List<DiscoveryCandidate> discover(EntityType type) {
                return Stream.of(titles).map(title -> new DiscoveryCandidate(title, null, "Proche de Go")).toList();
            }
        };
    }
}
