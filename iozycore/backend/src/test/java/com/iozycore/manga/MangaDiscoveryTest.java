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

/** Ideas of mangas: the other works of the authors this account owns. */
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

        new MangaDiscovery(new OwnedWorks(entities, ownerships), experiences, aniList).discover(EntityTypeFixtures.MANGA);

        assertThat(aniList.asked).containsExactly("Kentarou Miura");
    }

    private List<DiscoveryCandidate> discover() {
        return new MangaDiscovery(everythingOwnedIn(entities), experiences, aniList).discover(EntityTypeFixtures.MANGA);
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
        final List<String> asked = new ArrayList<>();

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
