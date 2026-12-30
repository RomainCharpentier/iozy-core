package com.iozycore.manga;

import com.iozycore.core.domain.catalog.Entity;
import com.iozycore.core.domain.catalog.EntityTypeFixtures;
import com.iozycore.core.domain.catalog.Variant;
import com.iozycore.core.domain.insights.ReleaseDate;
import com.iozycore.core.domain.insights.ReleaseEntry;
import com.iozycore.core.domain.ownership.Ownership;
import com.iozycore.core.domain.ownership.OwnershipCondition;
import com.iozycore.core.domain.wishlist.WishlistEntry;
import com.iozycore.core.domain.work.WorkElement;
import com.iozycore.core.domain.work.WorkElements;
import com.iozycore.core.domain.work.WorkElementsContext;
import com.iozycore.core.testing.InMemoryEntityRepository;
import com.iozycore.core.testing.InMemoryOwnershipRepository;
import com.iozycore.manga.domain.EditionTier;
import com.iozycore.manga.domain.MangaEdition;
import com.iozycore.manga.domain.followededition.FollowedEdition;
import com.iozycore.manga.domain.followededition.FollowedEditionRepository;
import com.iozycore.manga.insights.CollectionProgressService;
import com.iozycore.manga.testing.InMemoryMangaEditionRepository;
import com.iozycore.manga.testing.InMemoryVolumeSearchCacheRepository;
import com.iozycore.manga.metadata.VolumeCandidate;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.tuple;

/** The volumes of a series as elements: one edition, its total when known, its gaps, its announced volumes. */
class MangaWorkElementsTest {

    private static final LocalDate TODAY = LocalDate.of(2026, 11, 8);

    private final InMemoryEntityRepository entities = new InMemoryEntityRepository();
    private final InMemoryOwnershipRepository ownerships = new InMemoryOwnershipRepository();
    private final InMemoryMangaEditionRepository editions = new InMemoryMangaEditionRepository();
    private final FakeFollowedEditions followed = new FakeFollowedEditions();
    private final InMemoryVolumeSearchCacheRepository searches = new InMemoryVolumeSearchCacheRepository();
    private final MangaWorkElements source = new MangaWorkElements(
            new CollectionProgressService(entities, ownerships, editions), followed, searches);

    @Test
    void with_a_known_total_lists_every_volume_and_the_gaps_are_missing() {
        Entity serie = Entity.create(EntityTypeFixtures.MANGA.id(), "Akira");
        Variant one = serie.addVariant("Tome 1", Map.of("edition", "Glénat", "volumeNumber", 1,
                "coverImageUrl", "https://img/1.jpg"));
        Variant three = serie.addVariant("Tome 3", Map.of("edition", "Glénat", "volumeNumber", 3));
        entities.save(serie);
        editions.save(MangaEdition.create(serie.id(), "Akira", "Glénat", EditionTier.STANDARD, "Glénat", 6,
                null, false, false, null));
        Ownership copy = Ownership.acquire(serie.id(), one.id(), OwnershipCondition.NEW, TODAY, null);
        WishlistEntry wish = WishlistEntry.addVariant(serie.id(), three.id(), TODAY);

        WorkElements elements = elementsOf(serie, List.of(copy), List.of(wish), List.of());

        assertThat(elements.totalCount()).isEqualTo(6);
        assertThat(elements.elements()).extracting(WorkElement::number).containsExactly(1, 2, 3, 4, 5, 6);
        assertThat(elements.elements()).extracting(WorkElement::state).containsExactly(
                WorkElement.State.OWNED, WorkElement.State.MISSING, WorkElement.State.WANTED,
                WorkElement.State.MISSING, WorkElement.State.MISSING, WorkElement.State.MISSING);
        WorkElement first = elements.elements().get(0);
        assertThat(first.label()).isEqualTo("Tome 1");
        assertThat(first.ownershipId()).isEqualTo(copy.id());
        assertThat(first.variantId()).isEqualTo(one.id());
        assertThat(first.coverImageUrl()).isEqualTo("https://img/1.jpg");
        assertThat(elements.elements().get(1).variantId()).isNull();
    }

    @Test
    void a_volume_catalogued_twice_is_the_owned_one() {
        Entity serie = Entity.create(EntityTypeFixtures.MANGA.id(), "Akira");
        serie.addVariant("Tome 3", Map.of("volumeNumber", 3));
        Variant kana = serie.addVariant("Tome 3 — Kana", Map.of("edition", "Kana", "volumeNumber", 3));
        entities.save(serie);
        Ownership copy = Ownership.acquire(serie.id(), kana.id(), OwnershipCondition.NEW, TODAY, null);

        WorkElement three = elementsOf(serie, List.of(copy), List.of(), List.of()).elements().stream()
                .filter(e -> Integer.valueOf(3).equals(e.number())).findFirst().orElseThrow();

        assertThat(three.state()).isEqualTo(WorkElement.State.OWNED);
        assertThat(three.ownershipId()).isEqualTo(copy.id());
    }

    @Test
    void without_a_total_the_total_stays_unknown_and_only_known_numbers_are_listed() {
        Entity serie = Entity.create(EntityTypeFixtures.MANGA.id(), "Sans total");
        Variant one = serie.addVariant("Tome 1", Map.of("edition", "Kana", "volumeNumber", 1));
        serie.addVariant("Tome 3", Map.of("edition", "Kana", "volumeNumber", 3));
        entities.save(serie);

        WorkElements elements = elementsOf(serie,
                List.of(Ownership.acquire(serie.id(), one.id(), OwnershipCondition.NEW, TODAY, null)),
                List.of(), List.of());

        assertThat(elements.totalCount()).isNull();
        // Volume 2 is a gap before a known volume 3: published, not owned.
        assertThat(elements.elements()).extracting(WorkElement::number).containsExactly(1, 2, 3);
    }

    @Test
    void an_announced_volume_of_the_edition_is_upcoming() {
        Entity serie = Entity.create(EntityTypeFixtures.MANGA.id(), "Annoncée");
        Variant one = serie.addVariant("Tome 1", Map.of("edition", "Kana", "volumeNumber", 1));
        entities.save(serie);
        ReleaseEntry tome2 = new ReleaseEntry(ReleaseDate.ofDay(TODAY.plusDays(10)), serie.id(), serie.title(),
                serie.entityTypeId(), "Tome 2 · Kana", 2, "Kana", "https://img/2.jpg",
                ReleaseEntry.Relation.MISSING, "GOOGLE_BOOKS");
        ReleaseEntry otherEdition = new ReleaseEntry(ReleaseDate.ofDay(TODAY.plusDays(5)), serie.id(), serie.title(),
                serie.entityTypeId(), "Tome 9 · Perfect", 9, "Perfect", null,
                ReleaseEntry.Relation.MISSING, "GOOGLE_BOOKS");

        WorkElements elements = elementsOf(serie,
                List.of(Ownership.acquire(serie.id(), one.id(), OwnershipCondition.NEW, TODAY, null)),
                List.of(), List.of(tome2, otherEdition));

        assertThat(elements.elements()).extracting(WorkElement::number).containsExactly(1, 2);
        WorkElement announced = elements.elements().get(1);
        assertThat(announced.state()).isEqualTo(WorkElement.State.UPCOMING);
        assertThat(announced.releaseDate()).isEqualTo(tome2.date());
        assertThat(announced.coverImageUrl()).isEqualTo("https://img/2.jpg");
    }

    @Test
    void the_followed_edition_wins_over_the_owned_one() {
        Entity serie = Entity.create(EntityTypeFixtures.MANGA.id(), "Deux éditions");
        Variant kana = serie.addVariant("Tome 1", Map.of("edition", "Kana", "volumeNumber", 1));
        serie.addVariant("Tome 1 Perfect", Map.of("edition", "Perfect", "volumeNumber", 1));
        serie.addVariant("Tome 2 Perfect", Map.of("edition", "Perfect", "volumeNumber", 2));
        entities.save(serie);
        followed.save(FollowedEdition.create(serie.id(), "Perfect"));

        WorkElements elements = elementsOf(serie,
                List.of(Ownership.acquire(serie.id(), kana.id(), OwnershipCondition.NEW, TODAY, null)),
                List.of(), List.of());

        assertThat(elements.elements()).hasSize(2)
                .allMatch(element -> element.state() == WorkElement.State.MISSING);
    }

    @Test
    void a_copy_of_the_whole_series_or_of_an_unnumbered_volume_is_never_dropped() {
        Entity serie = Entity.create(EntityTypeFixtures.MANGA.id(), "Coffret");
        Variant one = serie.addVariant("Tome 1", Map.of("edition", "Kana", "volumeNumber", 1));
        Variant artbook = serie.addVariant("Artbook", Map.of("edition", "Kana"));
        serie.addVariant("Guide", Map.of("edition", "Kana"));
        entities.save(serie);
        editions.save(MangaEdition.create(serie.id(), "Coffret", "Kana", EditionTier.STANDARD, "Kana", 2,
                null, false, false, null));
        Ownership whole = Ownership.acquire(serie.id(), null, OwnershipCondition.NEW, TODAY, null);
        Ownership book = Ownership.acquire(serie.id(), artbook.id(), OwnershipCondition.NEW, TODAY, null);
        Ownership first = Ownership.acquire(serie.id(), one.id(), OwnershipCondition.NEW, TODAY, null);

        WorkElements elements = elementsOf(serie, List.of(whole, book, first), List.of(), List.of());

        // Volumes 1 and 2, then the series as a whole, then the owned artbook; the unowned guide stays out.
        assertThat(elements.elements()).extracting(WorkElement::label)
                .containsExactly("Tome 1", "Tome 2", "Coffret", "Artbook");
        assertThat(elements.elements()).extracting(WorkElement::ownershipId)
                .containsExactly(first.id(), null, whole.id(), book.id());
        assertThat(elements.totalCount()).isEqualTo(4);
    }

    @Test
    void a_series_with_no_numbered_volume_is_left_to_the_core_default() {
        Entity serie = Entity.create(EntityTypeFixtures.MANGA.id(), "One shot");
        entities.save(serie);

        List<WorkElements> result = source.elementsOf(new WorkElementsContext(EntityTypeFixtures.MANGA,
                List.of(serie), List.of(Ownership.acquire(serie.id(), null, OwnershipCondition.NEW, TODAY, null)),
                List.of(), List.of(), TODAY));

        assertThat(result).isEmpty();
    }

    @Test
    void only_the_editions_of_the_works_asked_are_read() {
        Entity serie = Entity.create(EntityTypeFixtures.MANGA.id(), "Lue seule");
        serie.addVariant("Tome 1", Map.of("edition", "Kana", "volumeNumber", 1));
        entities.save(serie);
        InMemoryMangaEditionRepository noFullScan = new InMemoryMangaEditionRepository() {
            @Override
            public List<MangaEdition> findAll() {
                throw new AssertionError("every edition of the database was read");
            }
        };
        noFullScan.save(MangaEdition.create(serie.id(), "Lue seule", "Kana", EditionTier.STANDARD, "Kana", 3,
                null, false, false, null));
        noFullScan.save(MangaEdition.create(UUID.randomUUID(), "Autre", "Kana", EditionTier.STANDARD, "Kana", 9,
                null, false, false, null));
        MangaWorkElements scoped = new MangaWorkElements(
                new CollectionProgressService(entities, ownerships, noFullScan), followed, searches);

        List<WorkElements> result = scoped.elementsOf(new WorkElementsContext(EntityTypeFixtures.MANGA,
                List.of(serie), List.of(), List.of(), List.of(), TODAY));

        assertThat(result).singleElement().extracting(WorkElements::totalCount).isEqualTo(3);
    }

    @Test
    void a_missing_volume_takes_the_cover_its_search_found_for_its_number_never_another() {
        Entity serie = Entity.create(EntityTypeFixtures.MANGA.id(), "Pluto");
        serie.mergeAttributes(Map.of("mangaka", "Naoki Urasawa"));
        Variant one = serie.addVariant("Tome 1", Map.of("edition", "Kana", "volumeNumber", 1,
                "coverImageUrl", "https://img/own-1.jpg"));
        entities.save(serie);
        editions.save(MangaEdition.create(serie.id(), "Pluto", "Kana", EditionTier.STANDARD, "Kana", 4,
                null, false, false, null));
        searches.store("pluto", "naoki urasawa",
                new VolumeCandidate("Kana", 1, "https://bnf/kana-1.jpg", "Pluto 1", null, null, null),
                new VolumeCandidate("Deluxe", 2, "https://bnf/deluxe-2.jpg", "Pluto 2", null, null, null),
                new VolumeCandidate("Kana", 2, "https://bnf/kana-2.jpg", "Pluto 2", null, null, null),
                new VolumeCandidate("Deluxe", 3, "https://bnf/deluxe-3.jpg", "Pluto 3", null, null, null));
        Ownership copy = Ownership.acquire(serie.id(), one.id(), OwnershipCondition.NEW, TODAY, null);

        Map<Integer, String> covers = new java.util.HashMap<>();
        elementsOf(serie, List.of(copy), List.of(), List.of()).elements()
                .forEach(element -> covers.put(element.number(), element.coverImageUrl()));

        // Its own cover wins; then the same edition; never the number in another edition.
        assertThat(covers).containsEntry(1, "https://img/own-1.jpg")
                .containsEntry(2, "https://bnf/kana-2.jpg");
        assertThat(covers.get(3)).isNull();
        assertThat(covers.get(4)).isNull();
    }

    @Test
    void an_edition_nobody_added_yet_shows_the_volumes_its_search_found() {
        Entity serie = Entity.create(EntityTypeFixtures.MANGA.id(), "Berserk");
        serie.mergeAttributes(Map.of("mangaka", "Kentaro Miura"));
        Variant one = serie.addVariant("Tome 1", Map.of("edition", "Glénat", "volumeNumber", 1));
        Variant collector = serie.addVariant("Tome 42", Map.of("edition", "Édition Collector", "volumeNumber", 42));
        entities.save(serie);
        searches.store("berserk", "kentaro miura",
                new VolumeCandidate("Glénat", 1, "https://bnf/glenat-1.jpg", "Berserk 1", null, null, null),
                new VolumeCandidate("Édition Collector", 1, null, "Berserk 1", null, null, null),
                new VolumeCandidate("Édition Collector", 42, null, "Berserk 42", null, null, null),
                new VolumeCandidate("Édition Prestige", 1, "https://bnf/prestige-1.jpg", "Berserk 1", null, null, null),
                new VolumeCandidate("Édition Prestige", 2, "https://bnf/prestige-2.jpg", "Berserk 2", null, null, null),
                new VolumeCandidate("Édition Prestige", 3, null, "Berserk 3", null, null, "2999-01"));
        List<Ownership> owned = List.of(Ownership.acquire(serie.id(), one.id(), OwnershipCondition.NEW, TODAY, null),
                Ownership.acquire(serie.id(), collector.id(), OwnershipCondition.NEW, TODAY, null));

        WorkElements byDefault = elementsOf(serie, owned, List.of(), List.of());
        assertThat(byDefault.editions()).containsExactlyInAnyOrder("Glénat", "Édition Collector", "Édition Prestige")
                .endsWith("Édition Prestige");

        // Volume 3 is not out: it is not missing. Volume 1 is owned in another edition.
        WorkElements prestige = elementsOf(serie, owned, "édition prestige");
        assertThat(prestige.edition()).isEqualTo("Édition Prestige");
        assertThat(prestige.totalCount()).isNull();
        assertThat(prestige.elements()).extracting(WorkElement::number, WorkElement::state, WorkElement::coverImageUrl)
                .containsExactly(tuple(1, WorkElement.State.MISSING, "https://bnf/prestige-1.jpg"),
                        tuple(2, WorkElement.State.MISSING, "https://bnf/prestige-2.jpg"));

        // A collector edition exists for a few volumes only: 2 to 41 are not gaps.
        assertThat(elementsOf(serie, owned, "Édition Collector").elements())
                .extracting(WorkElement::number, WorkElement::state)
                .containsExactly(tuple(1, WorkElement.State.MISSING), tuple(42, WorkElement.State.OWNED));

        // A name nobody knows: the page keeps the edition it shows by default.
        assertThat(elementsOf(serie, owned, "Panini").edition()).isEqualTo(byDefault.edition());
    }

    private WorkElements elementsOf(Entity serie, List<Ownership> owned, String edition) {
        return source.elementsOf(new WorkElementsContext(EntityTypeFixtures.MANGA, List.of(serie), owned, List.of(),
                List.of(), TODAY, false, edition)).get(0);
    }

    private WorkElements elementsOf(Entity serie, List<Ownership> owned, List<WishlistEntry> wished,
                                    List<ReleaseEntry> releases) {
        List<WorkElements> result = source.elementsOf(new WorkElementsContext(EntityTypeFixtures.MANGA,
                List.of(serie), owned, wished, releases, TODAY));
        assertThat(result).hasSize(1);
        return result.get(0);
    }

    private static class FakeFollowedEditions implements FollowedEditionRepository {
        private final Map<UUID, FollowedEdition> store = new HashMap<>();

        @Override
        public FollowedEdition save(FollowedEdition followedEdition) {
            store.put(followedEdition.entityId(), followedEdition);
            return followedEdition;
        }

        @Override
        public Optional<FollowedEdition> findByEntityId(UUID entityId) {
            return Optional.ofNullable(store.get(entityId));
        }

        @Override
        public List<FollowedEdition> findByEntityIdIn(List<UUID> entityIds) {
            return entityIds.stream().map(store::get).filter(Objects::nonNull).toList();
        }

        @Override
        public void deleteByEntityId(UUID entityId) {
            store.remove(entityId);
        }
    }
}
