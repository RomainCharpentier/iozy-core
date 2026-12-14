package com.iozycore.integration;

import com.iozycore.core.application.VariantDeletionService;
import com.iozycore.core.application.auth.AppUserDetailsService;
import com.iozycore.core.domain.catalog.Entity;
import com.iozycore.core.domain.catalog.EntityRepository;
import com.iozycore.core.domain.catalog.EntityTypeFixtures;
import com.iozycore.core.domain.ownership.Ownership;
import com.iozycore.core.domain.ownership.OwnershipCondition;
import com.iozycore.core.domain.ownership.OwnershipRepository;
import com.iozycore.core.domain.shared.DefaultOwner;
import com.iozycore.core.domain.shared.VariantDeletionNotAllowedException;
import com.iozycore.core.domain.wishlist.WishlistEntry;
import com.iozycore.core.domain.wishlist.WishlistEntryRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/**
 * F-03: a shared volume stays in the catalogue while another account owns or
 * wants it. Before, deleting it took the other account's wish with it
 * (ON DELETE CASCADE), and nobody was told.
 *
 * <p>Outside a transaction, like {@link WorkElementOwningIsolationTest}: Hibernate
 * reads the owner when a session opens, so each call is its own request.
 */
@Transactional(propagation = Propagation.NOT_SUPPORTED)
class VariantDeletionIsolationTest extends PostgresIntegrationTest {

    private static final UUID ALICE = DefaultOwner.ID;
    private static final UUID BOB = UUID.randomUUID();

    @Autowired private VariantDeletionService deletion;
    @Autowired private EntityRepository catalogue;
    @Autowired private OwnershipRepository ownerships;
    @Autowired private WishlistEntryRepository wishes;
    @Autowired private JdbcTemplate jdbc;

    private UUID createdWork;

    @AfterEach
    void cleanUp() {
        if (createdWork != null) {
            jdbc.update("DELETE FROM wishlist_entry WHERE entity_id = ?", createdWork);
            jdbc.update("DELETE FROM ownership WHERE entity_id = ?", createdWork);
            jdbc.update("DELETE FROM variant WHERE entity_id = ?", createdWork);
            jdbc.update("DELETE FROM entity WHERE id = ?", createdWork);
        }
        SecurityContextHolder.clearContext();
    }

    private void signIn(UUID account) {
        SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken(
                new AppUserDetailsService.Principal(account, account + "@example.com", "{noop}x", "Compte", false),
                null, List.of()));
    }

    @Test
    void a_volume_another_account_wants_or_owns_is_not_deleted_and_its_wish_stays() {
        Entity created = Entity.create(EntityTypeFixtures.MANGA.id(), "Pluto " + UUID.randomUUID());
        UUID wanted = created.addVariant("Tome 1", Map.of("volumeNumber", 1)).id();
        UUID owned = created.addVariant("Tome 2", Map.of("volumeNumber", 2)).id();
        UUID free = created.addVariant("Tome 3", Map.of("volumeNumber", 3)).id();
        created.addVariant("Tome 4", Map.of("volumeNumber", 4));
        Entity work = catalogue.save(created);
        createdWork = work.id();

        signIn(BOB);
        wishes.save(WishlistEntry.addVariant(work.id(), wanted, LocalDate.now()));
        ownerships.save(Ownership.acquire(work.id(), owned, OwnershipCondition.NEW, LocalDate.now(), null));

        signIn(ALICE);
        assertThatThrownBy(() -> deletion.delete(work.id(), wanted))
                .isInstanceOf(VariantDeletionNotAllowedException.class)
                .hasMessage("Impossible de supprimer ce tome : un autre compte l'a dans sa collection ou ses envies.");
        assertThatThrownBy(() -> deletion.delete(work.id(), owned))
                .isInstanceOf(VariantDeletionNotAllowedException.class);
        deletion.delete(work.id(), free);

        assertThat(jdbc.queryForObject("SELECT count(*) FROM wishlist_entry WHERE variant_id = ?", Long.class, wanted))
                .isEqualTo(1);
        assertThat(jdbc.queryForObject("SELECT count(*) FROM variant WHERE entity_id = ?", Long.class, work.id()))
                .isEqualTo(3);
    }
}
