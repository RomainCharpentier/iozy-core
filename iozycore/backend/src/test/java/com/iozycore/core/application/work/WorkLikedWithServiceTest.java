package com.iozycore.core.application.work;

import com.iozycore.core.application.EntityService;
import com.iozycore.core.application.auth.UtilisateurCourant;
import com.iozycore.core.application.insights.DiscoverySource;
import com.iozycore.core.domain.catalog.Entity;
import com.iozycore.core.domain.catalog.EntityType;
import com.iozycore.core.domain.catalog.EntityTypeFixtures;
import com.iozycore.core.domain.insights.DiscoveryCandidate;
import com.iozycore.core.domain.wishlist.WishlistEntry;
import com.iozycore.core.testing.InMemoryDismissedIdeas;
import com.iozycore.core.testing.InMemoryEntityRepository;
import com.iozycore.core.testing.InMemoryEntityTypeRepository;
import com.iozycore.core.testing.InMemoryWishlistEntryRepository;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** The page of a work never proposes again what the account said no to, or already wants. */
class WorkLikedWithServiceTest {

    private final InMemoryDismissedIdeas dismissed = new InMemoryDismissedIdeas();
    private final InMemoryWishlistEntryRepository wishes = new InMemoryWishlistEntryRepository();
    private final InMemoryEntityRepository entities = new InMemoryEntityRepository();
    private final UtilisateurCourant account = new UtilisateurCourant();

    @Test
    void leaves_out_an_idea_the_account_dismissed_or_wants_and_the_universes_with_no_signal() {
        dismissed.add(account.proprietaire(), "Kasane");
        Entity wanted = entities.save(Entity.create(EntityTypeFixtures.MANGA.id(), "Berserk"));
        wishes.save(WishlistEntry.add(wanted.id(), LocalDate.of(2026, 12, 29)));

        assertThat(service(EntityTypeFixtures.MANGA).likedWith(UUID.randomUUID()))
                .extracting(DiscoveryCandidate::title).containsExactly("Pluto");
        assertThat(service(EntityTypeFixtures.BOARD_GAME).likedWith(UUID.randomUUID())).isEmpty();
    }

    @Test
    void finds_what_is_close_to_a_work_without_a_page_and_writes_nothing() {
        dismissed.add(account.proprietaire(), "Kasane");

        assertThat(service(EntityTypeFixtures.MANGA).closeTo(EntityTypeFixtures.MANGA.id(), "Monster", Map.of("malId", "1")))
                .extracting(DiscoveryCandidate::title).containsExactly("Berserk", "Pluto");
        assertThat(entities.findAllByType(EntityTypeFixtures.MANGA.id())).isEmpty();
        assertThatThrownBy(() -> service(EntityTypeFixtures.MANGA).closeTo(EntityTypeFixtures.MANGA.id(), " ", Map.of()))
                .isInstanceOf(IllegalArgumentException.class);
    }

    private WorkLikedWithService service(EntityType type) {
        DiscoverySource mangas = new DiscoverySource() {
            @Override
            public boolean supports(EntityType candidate) {
                return candidate.id().equals(EntityTypeFixtures.MANGA.id());
            }

            @Override
            public List<DiscoveryCandidate> discover(EntityType ignored) {
                return List.of();
            }

            @Override
            public List<DiscoveryCandidate> likedWith(EntityType ignored, Entity work) {
                return List.of(new DiscoveryCandidate("KASANE", null, "", Map.of()), new DiscoveryCandidate("Berserk", null, "", Map.of()),
                        new DiscoveryCandidate("Pluto", null, "", Map.of()));
            }
        };
        EntityService works = new EntityService(null, null, null, null, null, null, null, null) {
            @Override
            public Entity get(UUID id) {
                return Entity.create(type.id(), "Monster");
            }
        };
        return new WorkLikedWithService(works, new InMemoryEntityTypeRepository(EntityTypeFixtures.MANGA, EntityTypeFixtures.BOARD_GAME),
                List.of(mangas), dismissed, wishes, entities, account);
    }
}
