package com.iozycore.core.application.home;

import com.iozycore.core.application.auth.UtilisateurCourant;
import com.iozycore.core.application.insights.CollectorIntentions;
import com.iozycore.core.application.insights.DiscoverySource;
import com.iozycore.core.application.insights.OwnedWorks;
import com.iozycore.core.application.insights.ReleaseCalendarService;
import com.iozycore.core.application.work.WorkReadModel;
import com.iozycore.core.domain.catalog.Entity;
import com.iozycore.core.domain.catalog.EntityType;
import com.iozycore.core.domain.catalog.EntityTypeFixtures;
import com.iozycore.core.domain.experience.Experience;
import com.iozycore.core.domain.insights.DiscoveryCandidate;
import com.iozycore.core.domain.ownership.Ownership;
import com.iozycore.core.domain.ownership.OwnershipCondition;
import com.iozycore.core.domain.wishlist.WishlistEntry;
import com.iozycore.core.gemini.GeminiClient;
import com.iozycore.core.metadata.MetadataCandidate;
import com.iozycore.core.metadata.MetadataProvider;
import com.iozycore.core.metadata.MetadataSearchService;
import com.iozycore.core.metadata.catalog.CatalogSearchService;
import com.iozycore.core.testing.GeminiClients;
import com.iozycore.core.testing.InMemoryAiResponseCache;
import com.iozycore.core.testing.InMemoryDismissedIdeas;
import com.iozycore.core.testing.InMemoryEntityRepository;
import com.iozycore.core.testing.InMemoryEntityTypeRepository;
import com.iozycore.core.testing.InMemoryExperienceRepository;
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
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;

/** An idea is shown only when its reason names a work the person has. */
class GuideServiceTest {

    private static final UUID OWNER = UUID.randomUUID();
    private static final Set<String> COLLECTION = Set.of(
            GuideService.normalized("Monster"), GuideService.normalized("Terraforming Mars"), GuideService.normalized("Go"));

    @Test
    void keeps_a_reason_that_names_a_work_of_the_collection_whatever_its_spelling() {
        assertThat(GuideService.citesAWork("Comme tu as adoré Monster, plonge dans ce suspense.", COLLECTION, Set.of())).isTrue();
        assertThat(GuideService.citesAWork("Si tu aimes TERRAFORMING-MARS, ce jeu est pour toi.", COLLECTION, Set.of())).isTrue();
    }

    @Test
    void drops_a_reason_that_names_nothing_of_the_collection() {
        assertThat(GuideService.citesAWork("Non applicable, aucune œuvre similaire.", COLLECTION, Set.of())).isFalse();
        assertThat(GuideService.citesAWork("", COLLECTION, Set.of())).isFalse();
        assertThat(GuideService.citesAWork(null, COLLECTION, Set.of())).isFalse();
    }

    @Test
    void does_not_count_a_title_too_short_to_be_named_on_purpose() {
        // "Go" sits inside many words ("gourmand", "Godzilla"): it proves nothing.
        assertThat(GuideService.citesAWork("Un jeu gourmand en stratégie.", COLLECTION, Set.of())).isFalse();
    }

    @Test
    void drops_a_reason_that_leans_on_a_disliked_work_even_next_to_a_liked_one() {
        assertThat(GuideService.citesAWork("Comme Monster et Naruto.", Set.of("monster"), Set.of("naruto"))).isFalse();
        assertThat(GuideService.citesAWork("Comme Boruto: Naruto Next Generations.", Set.of("naruto"),
                Set.of("borutonarutonextgenerations"))).isFalse();
        assertThat(GuideService.citesAWork("Comme Boruto: Naruto Next Generations.",
                Set.of("borutonarutonextgenerations"), Set.of("naruto"))).isTrue();
    }

    // ------------------------------------------ "Already read": known, rated, not owned

    @Test
    void a_work_already_read_is_no_idea_but_its_good_rating_gives_some() {
        ScriptedGeminiTransport gemini = new ScriptedGeminiTransport().then(ScriptedGeminiTransport.answer("""
                {"recommandations": [{"titre": "Vagabond", "type": "%1$s", "pourquoi": "Comme Monster."},
                 {"titre": "Ascension", "type": "%1$s", "pourquoi": "Tu as aimé Vagabond."},
                 {"titre": "Gantz", "type": "%1$s", "pourquoi": "Comme Bleach."}]}""".formatted(EntityTypeFixtures.MANGA.label())));
        InMemoryEntityRepository entities = new InMemoryEntityRepository();
        InMemoryExperienceRepository experiences = new InMemoryExperienceRepository();
        Entity vagabond = readElsewhere(entities, experiences, "Vagabond", 9);
        readElsewhere(entities, experiences, "Bleach", 3);
        readElsewhere(entities, experiences, "Naruto", null);
        GuideService guide = guideOwningMonster(gemini, 9, List.of("Vagabond", "Ascension", "Gantz"), entities,
                new InMemoryWishlistEntryRepository(), experiences);

        GuideService.Recommendations ideas = guide.recommend();

        assertThat(ideas.items()).extracting(GuideService.Recommendation::title).containsExactly("Ascension");
        assertThat(ideas.loved()).extracting(GuideService.LovedWork::entityId).containsExactly(vagabond.id());
        assertThat(gemini.prompts().getFirst()).contains("Vagabond (déjà connue, pas possédée, note 9/10)")
                .contains("DÉJÀ CONNUES (à ne pas proposer) : Naruto");
    }

    @Test
    void the_ideas_from_one_work_are_those_whose_reason_names_it() {
        InMemoryEntityRepository entities = new InMemoryEntityRepository();
        InMemoryExperienceRepository experiences = new InMemoryExperienceRepository();
        Entity vagabond = readElsewhere(entities, experiences, "Vagabond", 9);
        DiscoverySource source = new DiscoverySource() {
            @Override
            public boolean supports(EntityType type) {
                return true;
            }

            @Override
            public List<DiscoveryCandidate> discover(EntityType type) {
                return List.of(new DiscoveryCandidate("Pluto", null, "Proche de Monster", Map.of()),
                        new DiscoveryCandidate("Ascension", null, "Proche de Vagabond", Map.of()),
                        new DiscoveryCandidate("Vagabond", null, "Proche de Vagabond", Map.of()));
            }
        };
        GuideService guide = guideOwningMonster(new ScriptedGeminiTransport(), 9, List.of(), entities,
                new InMemoryWishlistEntryRepository(), experiences, source);

        assertThat(guide.from(vagabond.id())).extracting(GuideService.Recommendation::title).containsExactly("Ascension");
    }

    // ------------------------------------------ Prepared before the visit

    @Test
    void a_prepared_day_asks_the_sources_and_the_model_once() {
        ScriptedGeminiTransport gemini = new ScriptedGeminiTransport().then(ScriptedGeminiTransport.answer("""
                {"oeuvres": [{"n": 1, "connue": true, "resume": "Un robot enquête.", "genre": "Policier", "mode": ""}]}"""))
                .then(ScriptedGeminiTransport.answer("""
                {"oeuvres": [{"n": 2}, {"n": 3}, {"n": 4}, {"n": 5}]}"""));
        AtomicInteger asked = new AtomicInteger();
        DiscoverySource readers = new DiscoverySource() {
            @Override
            public boolean supports(EntityType type) {
                return true;
            }

            @Override
            public boolean leads() {
                return true;
            }

            @Override
            public List<DiscoveryCandidate> discover(EntityType type) {
                asked.incrementAndGet();
                return Stream.of("Pluto", "Happy", "Billy Bat", "Yawara", "Real")
                        .map(title -> new DiscoveryCandidate(title, null, "Proche de Monster", Map.of())).toList();
            }
        };
        GuideService guide = guideOwningMonster(gemini, 9, List.of(), new InMemoryEntityRepository(),
                new InMemoryWishlistEntryRepository(), readers);

        assertThat(guide.prepare(OWNER)).as("four texts are missing").isFalse();
        assertThat(guide.prepare(OWNER)).isTrue();
        assertThat(guide.prepare(OWNER)).isTrue();

        assertThat(asked).hasValue(1);
        assertThat(gemini.sends()).isEqualTo(2);
        assertThat(gemini.prompts().getFirst()).contains("1. [" + EntityTypeFixtures.MANGA.label() + "] Pluto");
        assertThat(gemini.prompts().getLast()).as("a text already written is not asked again").doesNotContain("] Pluto");
    }

    private static Entity readElsewhere(InMemoryEntityRepository entities, InMemoryExperienceRepository experiences,
                                        String title, Integer rating) {
        Entity work = entities.save(Entity.create(EntityTypeFixtures.MANGA.id(), title));
        experiences.save(Experience.record_(work.id(), null, "READ", LocalDate.now(), rating, null));
        return work;
    }

    // ------------------------------------------ When the model gives nothing

    @Test
    void without_a_model_the_categories_take_turns_and_known_works_stay_out() {
        GuideService guide = guide(source(EntityTypeFixtures.MANGA, "Pluto", "Monster", "Happy"),
                source(EntityTypeFixtures.BOARD_GAME, "Cascadia"));

        GuideService.Recommendations ideas = guide.withoutModel(
                List.of(EntityTypeFixtures.MANGA, EntityTypeFixtures.BOARD_GAME), Map.of(), COLLECTION, "Rien.");

        assertThat(ideas.items()).extracting(GuideService.Recommendation::title).containsExactly("Pluto", "Cascadia", "Happy");
        assertThat(ideas.ai()).isFalse();
        assertThat(ideas.note()).isNull();
    }

    @Test
    void without_a_model_nor_an_idea_the_note_says_why() {
        GuideService.Recommendations ideas = guide().withoutModel(List.of(EntityTypeFixtures.MANGA), Map.of(), COLLECTION, "Pas de clé.");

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

    // ------------------------------------------ The right work, never one that looks like it

    @Test
    void a_work_of_the_shared_catalog_is_proposed_itself_not_a_title_that_looks_like_it() {
        ScriptedGeminiTransport gemini = new ScriptedGeminiTransport().then(ScriptedGeminiTransport.answer("""
                {"recommandations": [
                  {"titre": "Kingdom", "type": "Manga", "pourquoi": "Comme Monster."},
                  {"titre": "Berserk", "type": "Manga", "pourquoi": "Comme Monster."}]}"""));
        // Kingdom is in the catalog because another account owns it. No source has Berserk itself.
        GuideService guide = guideOwningMonster(gemini, 9, List.of("Kingdom Hearts", "Kingdom", "Boushoku no Berserk"), "Kingdom");

        assertThat(guide.recommend().items()).extracting(GuideService.Recommendation::title).containsExactly("Kingdom");
    }

    @Test
    void a_subtitle_is_the_same_work_a_longer_name_is_not() {
        assertThat(GuideService.hasSubtitle(GuideService.normalized("The Witcher 3"), "The Witcher 3: Wild Hunt")).isTrue();
        assertThat(GuideService.hasSubtitle(GuideService.normalized("Kingdom"), "Kingdom Hearts")).isFalse();
        assertThat(GuideService.hasSubtitle(GuideService.normalized("Jujutsu Kaisen"), "Jujutsu Kaisen 0: Tokyo")).isFalse();
    }

    @Test
    void a_wished_work_is_recognised_by_its_other_title_or_by_its_number() {
        ScriptedGeminiTransport gemini = new ScriptedGeminiTransport().then(ScriptedGeminiTransport.answer("""
                {"recommandations": [
                  {"titre": "Attack on Titan", "type": "Manga", "pourquoi": "Comme Monster."},
                  {"titre": "Shingeki", "type": "Manga", "pourquoi": "Comme Monster."},
                  {"titre": "Pluto", "type": "Manga", "pourquoi": "Comme Monster."}]}"""));
        InMemoryWishlistEntryRepository wishes = new InMemoryWishlistEntryRepository();
        InMemoryEntityRepository entities = new InMemoryEntityRepository();
        Entity titans = Entity.create(EntityTypeFixtures.MANGA.id(), "L'Attaque des Titans");
        titans.setAttribute("titleEnglish", "Attack on Titan");
        titans.setAttribute("malId", "Shingeki"); // the test source uses the title as number
        entities.save(titans);
        wishes.save(WishlistEntry.add(titans.id(), LocalDate.now()));

        GuideService guide = guideOwningMonster(gemini, 9, List.of("Attack on Titan", "Shingeki", "Pluto"), entities, wishes);

        assertThat(guide.recommend().items()).extracting(GuideService.Recommendation::title).containsExactly("Pluto");
    }

    // ------------------------------------------ The ratings

    @Test
    void the_model_reads_the_ratings_and_a_reason_that_names_a_disliked_work_is_dropped() {
        ScriptedGeminiTransport gemini = new ScriptedGeminiTransport().then(ScriptedGeminiTransport.answer(
                "{\"recommandations\": [{\"titre\": \"Pluto\", \"type\": \"Manga\", \"pourquoi\": \"Comme Monster.\"}]}"));

        GuideService.Recommendations ideas = guideOwningMonster(gemini, 3, List.of("Pluto"), null).recommend();

        assertThat(gemini.prompts()).singleElement().asString().contains("Monster (possédés 1, note 3/10)");
        assertThat(ideas.items()).isEmpty();
    }

    @Test
    void a_universe_that_leads_gives_its_ideas_without_asking_the_model() {
        ScriptedGeminiTransport gemini = new ScriptedGeminiTransport();
        DiscoverySource readers = leading(source(EntityTypeFixtures.MANGA, "Pluto", "Monster"));

        GuideService.Recommendations ideas = guideOwningMonster(gemini, readers).recommend();

        assertThat(ideas.items()).extracting(GuideService.Recommendation::title).containsExactly("Pluto");
        assertThat(ideas.ai()).isTrue(); // not a fallback: the page does not say "sans IA"
        assertThat(gemini.sends()).isZero();
    }

    // ------------------------------------------ "Pas pour moi"

    @Test
    void a_dismissed_idea_is_not_proposed_again_until_it_is_taken_back() {
        GuideService guide = guideOwningMonster(new ScriptedGeminiTransport(),
                leading(source(EntityTypeFixtures.MANGA, "Pluto", "Happy")));

        guide.dismiss("PLUTO!");
        assertThat(guide.recommend().items()).extracting(GuideService.Recommendation::title).containsExactly("Happy");

        guide.takeBack("PLUTO!");
        assertThat(guide.recommend().items()).extracting(GuideService.Recommendation::title).containsExactly("Pluto", "Happy");
    }

    @Test
    void a_dismissed_idea_stays_away_when_it_is_shown_under_another_title() {
        GuideService guide = guideOwningMonster(new ScriptedGeminiTransport(), leading(new DiscoverySource() {
            @Override
            public boolean supports(EntityType type) {
                return type.id().equals(EntityTypeFixtures.MANGA.id());
            }

            @Override
            public List<DiscoveryCandidate> discover(EntityType type) {
                return List.of(new DiscoveryCandidate("L'Attaque des Titans", null, "Comme Monster",
                        Map.of("titleEnglish", "Attack on Titan")));
            }
        }));

        guide.dismiss("Attack on Titan");

        assertThat(guide.recommend().items()).isEmpty();
    }

    @Test
    void the_model_reads_what_was_dismissed_and_cannot_bring_it_back() {
        ScriptedGeminiTransport gemini = new ScriptedGeminiTransport().then(ScriptedGeminiTransport.answer("""
                {"recommandations": [
                  {"titre": "Happy", "type": "Manga", "pourquoi": "Comme Monster."},
                  {"titre": "Pluto", "type": "Manga", "pourquoi": "Comme Monster."}]}"""));
        GuideService guide = guideOwningMonster(gemini, 9, List.of("Pluto", "Happy"), null);
        guide.dismiss("Happy");

        assertThat(guide.recommend().items()).extracting(GuideService.Recommendation::title).containsExactly("Pluto");
        assertThat(gemini.prompts()).singleElement().asString().contains("ÉCARTÉES (à ne pas proposer) : Happy");
    }

    @Test
    void an_idea_carries_what_its_source_says_of_it() {
        GuideService guide = guideOwningMonster(new ScriptedGeminiTransport(), leading(source(EntityTypeFixtures.MANGA, "Pluto")));

        assertThat(guide.recommend().items()).singleElement()
                .satisfies(idea -> assertThat(idea.attributes()).containsEntry("malId", "Pluto"));
    }

    private static DiscoverySource leading(DiscoverySource source) {
        return new DiscoverySource() {
            @Override
            public boolean supports(EntityType type) {
                return source.supports(type);
            }

            @Override
            public List<DiscoveryCandidate> discover(EntityType type) {
                return source.discover(type);
            }

            @Override
            public boolean leads() {
                return true;
            }
        };
    }

    private static GuideService guideOwningMonster(ScriptedGeminiTransport gemini, DiscoverySource... sources) {
        return guideOwningMonster(gemini, 9, List.of(), null, sources);
    }

    private static GuideService guideOwningMonster(ScriptedGeminiTransport gemini, int ratingOfMonster, List<String> searchFinds,
                                                   String ownedBySomeoneElse, DiscoverySource... sources) {
        InMemoryEntityRepository entities = new InMemoryEntityRepository();
        if (ownedBySomeoneElse != null) {
            entities.save(Entity.create(EntityTypeFixtures.MANGA.id(), ownedBySomeoneElse));
        }
        return guideOwningMonster(gemini, ratingOfMonster, searchFinds, entities, new InMemoryWishlistEntryRepository(), sources);
    }

    private static GuideService guideOwningMonster(ScriptedGeminiTransport gemini, int ratingOfMonster, List<String> searchFinds,
                                                   InMemoryEntityRepository entities, InMemoryWishlistEntryRepository wishes,
                                                   DiscoverySource... sources) {
        return guideOwningMonster(gemini, ratingOfMonster, searchFinds, entities, wishes, new InMemoryExperienceRepository(), sources);
    }

    private static GuideService guideOwningMonster(ScriptedGeminiTransport gemini, int ratingOfMonster, List<String> searchFinds,
                                                   InMemoryEntityRepository entities, InMemoryWishlistEntryRepository wishes,
                                                   InMemoryExperienceRepository experiences, DiscoverySource... sources) {
        InMemoryEntityTypeRepository types = new InMemoryEntityTypeRepository(EntityTypeFixtures.MANGA);
        InMemoryOwnershipRepository ownerships = new InMemoryOwnershipRepository();
        InMemoryWorkCollectorStatusRepository statuses = new InMemoryWorkCollectorStatusRepository();
        Entity monster = entities.save(Entity.create(EntityTypeFixtures.MANGA.id(), "Monster"));
        experiences.save(Experience.record_(monster.id(), null, "READ", LocalDate.now(), ratingOfMonster, null));
        ownerships.save(Ownership.acquire(monster.id(), null, OwnershipCondition.NEW, LocalDate.now(), null));
        WorkReadModel works = new WorkReadModel(entities, types, ownerships, wishes, statuses,
                new InMemoryWorkElementExclusionRepository(),
                new ReleaseCalendarService(types, entities, ownerships, wishes, new InMemoryFollowedWorkRepository(),
                        CollectorIntentions.stored(statuses), List.of()),
                List.of(), "Europe/Paris");
        InMemoryAiResponseCache cache = new InMemoryAiResponseCache();
        GeminiClient model = GeminiClients.scripted(gemini, cache, () -> OWNER, Clock.systemUTC());
        return new GuideService(works, types, search(entities, searchFinds), null, model,
                new OwnedWorks(entities, ownerships, experiences), List.of(sources),
                new InMemoryDismissedIdeas(), new UtilisateurCourant(), cache, new IdeaPitches(types, model, cache));
    }

    private static MetadataSearchService search(InMemoryEntityRepository entities, List<String> finds) {
        MetadataProvider provider = new MetadataProvider() {
            @Override
            public boolean supports(EntityType type) {
                return true;
            }

            @Override
            public List<MetadataCandidate> search(String query) {
                return finds.stream().map(title -> new MetadataCandidate("TEST", title, title, "cover", Map.of("malId", title))).toList();
            }
        };
        return new MetadataSearchService(List.of(provider), List.of(), new CatalogSearchService(entities));
    }

    private static GuideService guide(DiscoverySource... sources) {
        return new GuideService(null, null, null, null, null, null, List.of(sources), null, null, null, null);
    }

    private static DiscoverySource source(EntityType covered, String... titles) {
        return new DiscoverySource() {
            @Override
            public boolean supports(EntityType type) {
                return type.id().equals(covered.id());
            }

            @Override
            public List<DiscoveryCandidate> discover(EntityType type) {
                return Stream.of(titles).map(title -> new DiscoveryCandidate(title, null, "Proche de Go", Map.of("malId", title))).toList();
            }
        };
    }
}
