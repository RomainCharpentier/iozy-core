package com.iozycore.core.application;

import com.iozycore.manga.domain.EditionTier;
import com.iozycore.core.domain.catalog.Entity;
import com.iozycore.core.domain.catalog.EntityTypeFixtures;
import com.iozycore.manga.domain.MangaEdition;
import com.iozycore.core.domain.catalog.Variant;
import com.iozycore.core.domain.experience.Experience;
import com.iozycore.core.domain.ownership.Ownership;
import com.iozycore.core.domain.ownership.OwnershipCondition;
import com.iozycore.core.domain.shared.VariantDeletionNotAllowedException;
import com.iozycore.manga.domain.deals.MarketPriceObservation;
import com.iozycore.manga.domain.deals.MarketPriceObservationRepository;
import org.junit.jupiter.api.Test;
import com.iozycore.manga.testing.InMemoryMarketPriceObservationRepository;
import com.iozycore.core.testing.InMemoryEntityRepository;
import com.iozycore.core.testing.InMemoryExperienceRepository;
import com.iozycore.core.testing.InMemoryOwnershipRepository;
import com.iozycore.manga.testing.InMemoryMangaEditionRepository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;
import com.iozycore.core.domain.wishlist.WishlistEntry;
import com.iozycore.core.testing.InMemoryWishlistEntryRepository;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import com.iozycore.manga.MangaEditionDeletionGuard;
import com.iozycore.manga.MangaOrphanEditionCleanup;

/**
 * Checks the delete guard of a Volume (step 4, Series -> Edition -> Volume model)
 * with fake in-memory repositories - same pattern as OwnershipDeletionServiceTest.
 */
class VariantDeletionServiceTest {

    private final InMemoryEntityRepository entityRepository = new InMemoryEntityRepository();
    private final InMemoryOwnershipRepository ownershipRepository = new InMemoryOwnershipRepository();
    private final InMemoryExperienceRepository experienceRepository = new InMemoryExperienceRepository();
    private final InMemoryMangaEditionRepository mangaEditionRepository = new InMemoryMangaEditionRepository();
    private final InMemoryMarketPriceObservationRepository marketPriceObservationRepository =
            new InMemoryMarketPriceObservationRepository();
    private final EntityDeletionService entityDeletionService =
            new EntityDeletionService(entityRepository, id -> new EntityReferenceCounter.EntityReferences(
                    ownershipRepository.findByEntityId(id).size(), experienceRepository.findByEntityId(id).size(), 0, 0, 0), List.of(new MangaEditionDeletionGuard(mangaEditionRepository)));
    /** How many accounts the "SQL" sees on the volume, all accounts together. */
    private long holders = 0;
    private final InMemoryWishlistEntryRepository wishes = new InMemoryWishlistEntryRepository();
    private final VariantDeletionService service = new VariantDeletionService(entityRepository, ownershipRepository, experienceRepository, List.of(new MangaOrphanEditionCleanup(mangaEditionRepository, marketPriceObservationRepository)), entityDeletionService, variantId -> holders, wishes);

    @Test
    void a_variant_with_no_ownership_and_no_experience_is_deleted() {
        // A second volume keeps the Series non-empty, to isolate this test from the cascade
        // "0 volumes -> delete the Series" (see the dedicated tests further down).
        Entity entity = Entity.create(EntityTypeFixtures.MANGA.id(), "Death Note");
        Variant variant = entity.addVariant("Tome 1", Map.of("volumeNumber", 1));
        entity.addVariant("Tome 2", Map.of("volumeNumber", 2));
        entityRepository.save(entity);

        service.delete(entity.id(), variant.id());

        Entity reloaded = entityRepository.findById(entity.id()).orElseThrow();
        assertThat(reloaded.variants()).extracting(Variant::label).containsExactly("Tome 2");
    }

    @Test
    void a_variant_referenced_by_an_active_ownership_is_never_deleted() {
        Entity entity = Entity.create(EntityTypeFixtures.MANGA.id(), "Death Note");
        Variant variant = entity.addVariant("Tome 1", Map.of("volumeNumber", 1));
        entityRepository.save(entity);
        ownershipRepository.save(Ownership.acquire(entity.id(), variant.id(), OwnershipCondition.NEW, LocalDate.now(), null));

        assertThatThrownBy(() -> service.delete(entity.id(), variant.id()))
                .isInstanceOf(VariantDeletionNotAllowedException.class)
                .hasMessage("Impossible de supprimer ce tome : il a encore 1 exemplaire.");

        // Never a partial deletion: the guard blocks BEFORE any call to entity.removeVariant.
        assertThat(entityRepository.findById(entity.id()).orElseThrow().variants()).hasSize(1);
    }

    @Test
    void a_volume_another_account_holds_stays_in_the_catalogue_but_my_own_wish_does_not_hold_it() {
        Entity entity = Entity.create(EntityTypeFixtures.MANGA.id(), "Death Note");
        Variant held = entity.addVariant("Tome 1", Map.of("volumeNumber", 1));
        Variant wished = entity.addVariant("Tome 2", Map.of("volumeNumber", 2));
        entity.addVariant("Tome 3", Map.of("volumeNumber", 3));
        entityRepository.save(entity);

        holders = 2;
        assertThatThrownBy(() -> service.delete(entity.id(), held.id()))
                .isInstanceOf(VariantDeletionNotAllowedException.class)
                .hasMessage("Impossible de supprimer ce tome : 2 autres comptes l'ont dans leur collection ou leurs envies.");

        holders = 1;
        wishes.save(WishlistEntry.addVariant(entity.id(), wished.id(), LocalDate.now()));
        service.delete(entity.id(), wished.id());
        assertThat(entityRepository.findById(entity.id()).orElseThrow().variants()).hasSize(2);
    }

    @Test
    void a_variant_referenced_by_a_sold_ownership_is_still_never_deleted() {
        // Unlike EntityDeletionService (which already blocks on any
        // Ownership), this guard does not tell active from sold either - the ownership history
        // of THIS exact volume must never end up pointing at nothing.
        Entity entity = Entity.create(EntityTypeFixtures.MANGA.id(), "Death Note");
        Variant variant = entity.addVariant("Tome 1", Map.of("volumeNumber", 1));
        entityRepository.save(entity);
        Ownership sold = Ownership.acquire(entity.id(), variant.id(), OwnershipCondition.NEW, LocalDate.now(), null);
        sold.markSold();
        ownershipRepository.save(sold);

        assertThatThrownBy(() -> service.delete(entity.id(), variant.id()))
                .isInstanceOf(VariantDeletionNotAllowedException.class);
    }

    @Test
    void a_variant_referenced_by_an_experience_is_never_deleted() {
        Entity entity = Entity.create(EntityTypeFixtures.MANGA.id(), "Death Note");
        Variant variant = entity.addVariant("Tome 1", Map.of("volumeNumber", 1));
        entityRepository.save(entity);
        experienceRepository.save(Experience.record_(entity.id(), variant.id(), "READ", LocalDate.now(), 8, null));

        assertThatThrownBy(() -> service.delete(entity.id(), variant.id()))
                .isInstanceOf(VariantDeletionNotAllowedException.class)
                .hasMessage("Impossible de supprimer ce tome : il a encore 1 expérience.");
    }

    @Test
    void deleting_one_variant_never_affects_a_sibling_variant_even_if_it_is_owned() {
        Entity entity = Entity.create(EntityTypeFixtures.MANGA.id(), "Death Note");
        Variant tome1 = entity.addVariant("Tome 1", Map.of("volumeNumber", 1));
        Variant tome2 = entity.addVariant("Tome 2", Map.of("volumeNumber", 2));
        entityRepository.save(entity);
        ownershipRepository.save(Ownership.acquire(entity.id(), tome2.id(), OwnershipCondition.NEW, LocalDate.now(), null));

        service.delete(entity.id(), tome1.id()); // tome1 has no reference; tome2 has some, but is not concerned here

        assertThat(entityRepository.findById(entity.id()).orElseThrow().variants())
                .extracting(Variant::id).containsExactly(tome2.id());
    }

    @Test
    void a_volume_added_meanwhile_keeps_the_work() {
        Entity entity = Entity.create(EntityTypeFixtures.MANGA.id(), "Death Note");
        Variant tome1 = entity.addVariant("Tome 1", Map.of("volumeNumber", 1));
        entityRepository.save(entity);
        entityRepository.onSave = saved -> {
            Entity stored = Entity.reconstitute(saved.id(), saved.entityTypeId(), saved.title(), Map.of(), saved.variants(), Set.of());
            stored.addVariant("Tome 2", Map.of("volumeNumber", 2));
            return stored;
        };

        service.delete(entity.id(), tome1.id());

        assertThat(entityRepository.findById(entity.id()).orElseThrow().variants())
                .extracting(Variant::label).containsExactly("Tome 2");
    }

    @Test
    void deleting_a_variant_of_an_unknown_entity_fails_loudly() {
        assertThatThrownBy(() -> service.delete(UUID.randomUUID(), UUID.randomUUID()))
                .isInstanceOf(NotFoundException.class);
    }

    @Test
    void an_edition_with_a_recorded_market_observation_survives_losing_its_last_tome() {
        Entity entity = Entity.create(EntityTypeFixtures.MANGA.id(), "Sanctuary");
        Variant variant = entity.addVariant("Tome 1", Map.of("volumeNumber", 1));
        MangaEdition edition = mangaEditionRepository.save(MangaEdition.create(entity.id(), "Sanctuary",
                "Perfect Edition", EditionTier.PERFECT, "Glénat", 6, null, false, false, null));
        entity.linkVariantToEdition(variant.id(), edition.id());
        entityRepository.save(entity);
        marketPriceObservationRepository.save(MarketPriceObservation.record_(
                edition.id(), null, new BigDecimal("150"), null, null, LocalDate.now(), null));

        service.delete(entity.id(), variant.id()); // does not throw, the cascade just stops here

        assertThat(mangaEditionRepository.findById(edition.id())).isPresent(); // kept
    }

    @Test
    void deleting_the_last_tome_of_an_edition_cascades_to_delete_the_edition_too() {
        Entity entity = Entity.create(EntityTypeFixtures.MANGA.id(), "Death Note");
        Variant variant = entity.addVariant("Tome 1", Map.of("volumeNumber", 1));
        MangaEdition edition = mangaEditionRepository.save(MangaEdition.create(entity.id(), "Death Note",
                "Perfect Edition", EditionTier.DELUXE, "Kana", 6, null, false, false, null));
        entity.linkVariantToEdition(variant.id(), edition.id());
        entityRepository.save(entity);

        service.delete(entity.id(), variant.id());

        assertThat(mangaEditionRepository.findById(edition.id())).isEmpty();
    }

    @Test
    void deleting_a_tome_keeps_its_edition_alive_while_a_sibling_tome_still_uses_it() {
        Entity entity = Entity.create(EntityTypeFixtures.MANGA.id(), "Death Note");
        Variant tome1 = entity.addVariant("Tome 1", Map.of("volumeNumber", 1));
        Variant tome2 = entity.addVariant("Tome 2", Map.of("volumeNumber", 2));
        MangaEdition edition = mangaEditionRepository.save(MangaEdition.create(entity.id(), "Death Note",
                "Perfect Edition", EditionTier.DELUXE, "Kana", 6, null, false, false, null));
        entity.linkVariantToEdition(tome1.id(), edition.id());
        entity.linkVariantToEdition(tome2.id(), edition.id());
        entityRepository.save(entity);

        service.delete(entity.id(), tome1.id());

        assertThat(mangaEditionRepository.findById(edition.id())).isPresent(); // tome2 still uses it
    }

    @Test
    void deleting_the_last_tome_of_a_series_cascades_to_delete_the_series_too() {
        Entity entity = Entity.create(EntityTypeFixtures.MANGA.id(), "Death Note");
        Variant variant = entity.addVariant("Tome 1", Map.of("volumeNumber", 1));
        entityRepository.save(entity);

        service.delete(entity.id(), variant.id());

        assertThat(entityRepository.findById(entity.id())).isEmpty(); // no more volumes -> no more series
    }

    @Test
    void deleting_the_last_tome_without_any_edition_still_cascades_the_series() {
        // The rule is "0 volumes" and not "0 editions" - a Volume without a filled-in edition
        // (see QuickAddService, optional edition) counts just as much as a real
        // cataloged Volume as long as it still exists.
        Entity entity = Entity.create(EntityTypeFixtures.MANGA.id(), "Death Note");
        Variant variant = entity.addVariant("Tome 1", Map.of("volumeNumber", 1)); // no edition
        entityRepository.save(entity);

        service.delete(entity.id(), variant.id());

        assertThat(entityRepository.findById(entity.id())).isEmpty();
    }

    @Test
    void a_series_kept_alive_by_a_generic_ownership_survives_losing_its_last_tome() {
        // Ownership without a specific Variant (e.g. "One Piece" added without choosing a volume) -
        // the cascade "0 volumes -> delete the Series" must never ignore it
        // silently: EntityDeletionService blocks, the Series survives.
        Entity entity = Entity.create(EntityTypeFixtures.MANGA.id(), "One Piece");
        Variant variant = entity.addVariant("Tome 1", Map.of("volumeNumber", 1));
        entityRepository.save(entity);
        ownershipRepository.save(Ownership.acquire(entity.id(), null, OwnershipCondition.NEW, LocalDate.now(), null));

        service.delete(entity.id(), variant.id());

        Entity reloaded = entityRepository.findById(entity.id()).orElseThrow(); // still there
        assertThat(reloaded.variants()).isEmpty(); // the volume, itself, is gone
    }
}
