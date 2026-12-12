package com.iozycore.core.application.share;

import com.iozycore.core.application.insights.SeriesProgressGateway;
import com.iozycore.core.domain.catalog.Entity;
import com.iozycore.core.domain.catalog.EntityTypeFixtures;
import com.iozycore.core.domain.wishlist.WishlistEntry;
import com.iozycore.core.testing.InMemoryEntityRankRepository;
import com.iozycore.core.testing.InMemoryEntityRepository;
import com.iozycore.core.testing.InMemoryEntityTypeRepository;
import com.iozycore.core.testing.InMemoryExperienceRepository;
import com.iozycore.core.testing.InMemoryOwnershipRepository;
import com.iozycore.core.testing.InMemoryTierListItemRepository;
import com.iozycore.core.testing.InMemoryTierListRepository;
import com.iozycore.core.testing.InMemoryWishlistEntryRepository;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

class SharedSpaceQueryTest {

    private final InMemoryEntityRepository entities = new InMemoryEntityRepository();
    private final InMemoryWishlistEntryRepository wishes = new InMemoryWishlistEntryRepository();

    private final SharedSpaceQuery query = new SharedSpaceQuery(
            entities, new InMemoryEntityTypeRepository(EntityTypeFixtures.MANGA),
            new InMemoryOwnershipRepository(), wishes, new SeriesProgressGateway(List.of()),
            new InMemoryExperienceRepository(), new InMemoryTierListRepository(), new InMemoryTierListItemRepository(),
            new InMemoryEntityRankRepository());

    @Test
    void nothing_owned_nor_wished_gives_two_empty_lists_never_null() {
        SharedSpace space = query.current();

        assertThat(space.collection()).isNotNull().isEmpty();
        assertThat(space.wishlist()).isNotNull().isEmpty();
    }

    @Test
    void wishes_are_sorted_by_title_and_an_orphan_wish_is_skipped() {
        Entity zetman = entities.save(Entity.create(EntityTypeFixtures.MANGA.id(), "Zetman"));
        Entity akira = entities.save(Entity.create(EntityTypeFixtures.MANGA.id(), "akira"));
        wishes.save(WishlistEntry.add(zetman.id(), LocalDate.now()));
        wishes.save(WishlistEntry.add(akira.id(), LocalDate.now()));
        wishes.save(WishlistEntry.add(UUID.randomUUID(), LocalDate.now()));

        SharedSpace space = query.current();

        assertThat(space.wishlist()).extracting(SharedSpace.SharedWishlistItem::title)
                .containsExactly("akira", "Zetman");
        // A wished work is not owned: it stays out of the collection.
        assertThat(space.collection()).isEmpty();
    }
}
