package com.iozycore.manga;

import com.iozycore.core.application.insights.OwnedWorks;
import com.iozycore.core.domain.catalog.Entity;
import com.iozycore.core.domain.catalog.EntityTypeFixtures;
import com.iozycore.core.domain.experience.Experience;
import com.iozycore.core.domain.insights.DiscoveryCandidate;
import com.iozycore.core.metadata.MetadataCandidate;
import com.iozycore.core.metadata.SourceUnavailableException;
import com.iozycore.core.testing.InMemoryEntityRepository;
import com.iozycore.core.testing.InMemoryExperienceRepository;
import com.iozycore.core.testing.InMemoryOwnershipRepository;
import com.iozycore.manga.metadata.anilist.AniListMetadataProvider;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import static com.iozycore.core.testing.OwnedWorksFixtures.everythingOwnedIn;
import static com.iozycore.core.testing.OwnedWorksFixtures.owned;
import static org.assertj.core.api.Assertions.assertThat;

/** Ideas of mangas: what the readers of the liked works recommend, or else the other works of their authors. */
class MangaDiscoveryTest {

    private final InMemoryEntityRepository entities = new InMemoryEntityRepository();
    private final InMemoryExperienceRepository experiences = new InMemoryExperienceRepository();
    private final StubAniList aniList = new StubAniList();

    @Test
    void suggests_the_other_works_of_an_owned_author_and_names_the_owned_one() {
        manga("Monster", "Naoki Urasawa");
        aniList.answers = Map.of("Naoki Urasawa", List.of(work("MONSTER", null), work("Pluto", null)));

        assertThat(discover()).extracting(DiscoveryCandidate::title, DiscoveryCandidate::reason)
                .containsExactly(org.assertj.core.groups.Tuple.tuple("Pluto", "Du même auteur que Monster"));
    }

    @Test
    void an_owned_work_is_recognised_under_its_japanese_title_and_its_spin_offs_too() {
        Entity titans = manga("L'Attaque des Titans", "Hajime Isayama");
        titans.setAttribute("titleRomaji", "Shingeki no Kyojin");
        aniList.answers = Map.of("Hajime Isayama", List.of(work("Shingeki no Kyojin", "Attack on Titan"),
                work("Shingeki no Kyojin: Before the Fall", null), work("Orz", null)));

        assertThat(discover()).extracting(DiscoveryCandidate::title).containsExactly("Orz");
    }

    @Test
    void shows_the_english_title_when_there_is_one() {
        manga("Monster", "Naoki Urasawa");
        aniList.answers = Map.of("Naoki Urasawa", List.of(work("20 Seiki Shounen", "20th Century Boys")));

        assertThat(discover()).extracting(DiscoveryCandidate::title).containsExactly("20th Century Boys");
    }

    @Test
    void asks_for_the_author_of_the_best_rated_work_first() {
        manga("Pluto", "Naoki Urasawa");
        Entity berserk = manga("Berserk", "Kentarou Miura");
        experiences.save(Experience.record_(berserk.id(), null, "READ", LocalDate.now(), 9, null));

        discover();

        assertThat(aniList.asked).containsExactly("Kentarou Miura", "Naoki Urasawa");
    }

    @Test
    void a_silent_source_gives_no_idea_and_no_error() {
        manga("Monster", "Naoki Urasawa");
        aniList.answers = null;

        assertThat(discover()).isEmpty();
    }

    @Test
    void starts_from_what_this_account_owns_not_from_the_shared_catalog() {
        Entity berserk = manga("Berserk", "Kentarou Miura");
        manga("Monster", "Naoki Urasawa"); // in the catalog, owned by somebody else
        InMemoryOwnershipRepository ownerships = new InMemoryOwnershipRepository();
        ownerships.save(owned(berserk));

        new MangaDiscovery(new OwnedWorks(entities, ownerships, experiences), entities, aniList).discover(EntityTypeFixtures.MANGA);

        assertThat(aniList.asked).containsExactly("Kentarou Miura");
    }

    @Test
    void the_readers_of_the_best_rated_works_speak_first_and_those_of_a_disliked_one_are_not_heard() {
        rated(read("Berserk", "2"), 9);
        read("Monster", "1");
        rated(read("Naruto", "11"), 3);
        aniList.picks = List.of(pick("1", "Pluto", 200), pick("2", "Vinland Saga", 200), pick("2", "Monster", 900),
                pick("11", "Bleach", 900), pick("1", "Barely Known", 14));

        assertThat(discover()).extracting(DiscoveryCandidate::title, DiscoveryCandidate::reason).containsExactly(
                org.assertj.core.groups.Tuple.tuple("Vinland Saga", "Conseillé par les lecteurs de Berserk"),
                org.assertj.core.groups.Tuple.tuple("Pluto", "Conseillé par les lecteurs de Monster"));
        assertThat(aniList.asked).isEmpty();
    }

    @Test
    void a_work_recommended_from_two_liked_ones_passes_before_a_work_recommended_once() {
        read("Berserk", "2");
        read("Monster", "1");
        aniList.picks = List.of(pick("1", "Pluto", 300), pick("1", "Vagabond", 100), pick("2", "Vagabond", 100));

        assertThat(discover()).extracting(DiscoveryCandidate::title, DiscoveryCandidate::reason).containsExactly(
                org.assertj.core.groups.Tuple.tuple("Vagabond", "Conseillé par les lecteurs de Berserk et Monster"),
                org.assertj.core.groups.Tuple.tuple("Pluto", "Conseillé par les lecteurs de Monster"));
    }

    @Test
    void one_great_favorite_does_not_take_all_the_places() {
        rated(read("Berserk", "2"), 10);
        read("Monster", "1");
        aniList.picks = List.of(pick("2", "Vagabond", 900), pick("2", "Claymore", 800), pick("1", "Pluto", 20));

        assertThat(discover()).extracting(DiscoveryCandidate::title).containsExactly("Vagabond", "Pluto", "Claymore");
    }

    @Test
    void a_work_of_the_shared_catalog_keeps_its_french_title() {
        Entity monster = read("Monster", "1");
        read("L'Attaque des Titans", "Shingeki no Kyojin"); // the stub uses the title as id
        aniList.picks = List.of(pick("1", "Shingeki no Kyojin", 200));
        InMemoryOwnershipRepository ownerships = new InMemoryOwnershipRepository();
        ownerships.save(owned(monster));

        assertThat(new MangaDiscovery(new OwnedWorks(entities, ownerships, experiences), entities, aniList)
                .discover(EntityTypeFixtures.MANGA)).extracting(DiscoveryCandidate::title).containsExactly("L'Attaque des Titans");
    }

    @Test
    void the_ideas_of_one_work_come_from_its_readers_only_even_when_nobody_owns_it() {
        Entity monster = read("Monster", "1");
        Entity berserk = read("Berserk", "2");
        InMemoryOwnershipRepository ownerships = new InMemoryOwnershipRepository();
        ownerships.save(owned(berserk));
        aniList.picks = List.of(pick("1", "Pluto", 200), pick("1", "Berserk", 900), pick("1", "Monster: Another", 900),
                pick("2", "Vinland Saga", 900));

        assertThat(new MangaDiscovery(new OwnedWorks(entities, ownerships, experiences), entities, aniList)
                .likedWith(EntityTypeFixtures.MANGA, monster)).extracting(DiscoveryCandidate::title).containsExactly("Pluto");
    }

    private Entity read(String title, String malId) {
        Entity manga = manga(title, "Author of " + title);
        manga.setAttribute("malId", malId);
        entities.save(manga);
        return manga;
    }

    private void rated(Entity manga, int rating) {
        experiences.save(Experience.record_(manga.id(), null, "READ", LocalDate.now(), rating, null));
    }

    private static AniListMetadataProvider.ReaderPick pick(String fromMalId, String title, int votes) {
        return new AniListMetadataProvider.ReaderPick(fromMalId,
                new MetadataCandidate("ANILIST", title, title, null, Map.of("titleRomaji", title, "malId", title)), votes);
    }

    private List<DiscoveryCandidate> discover() {
        return new MangaDiscovery(everythingOwnedIn(entities, experiences), entities, aniList).discover(EntityTypeFixtures.MANGA);
    }

    private Entity manga(String title, String author) {
        Entity manga = Entity.create(EntityTypeFixtures.MANGA.id(), title);
        manga.setAttribute("mangaka", author);
        entities.save(manga);
        return manga;
    }

    private static MetadataCandidate work(String romaji, String english) {
        return new MetadataCandidate("ANILIST", romaji, romaji, null,
                english == null ? Map.of("titleRomaji", romaji) : Map.of("titleRomaji", romaji, "titleEnglish", english));
    }

    private static class StubAniList extends AniListMetadataProvider {
        Map<String, List<MetadataCandidate>> answers = Map.of();
        List<ReaderPick> picks = List.of();
        final List<String> asked = new ArrayList<>();

        @Override
        public List<ReaderPick> pickedByReadersOf(List<Integer> malIds) {
            return picks;
        }

        @Override
        public List<MetadataCandidate> worksBy(String author) {
            asked.add(author);
            if (answers == null) {
                throw new SourceUnavailableException("AniList answered 503");
            }
            return answers.getOrDefault(author, List.of());
        }
    }
}
