package com.iozycore.core.domain.catalog;

import com.iozycore.core.domain.shared.Barcodes;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Stream;

/**
 * Domain port for the persistence of Entity. The implementation
 * (JPA/PostgreSQL) lives in infrastructure - the domain only knows
 * this interface (Clean Architecture, steps 10-11 of the design).
 */
public interface EntityRepository {

    Entity save(Entity entity);

    Optional<Entity> findById(UUID id);

    /**
     * Loads several works at once. Unknown ids are left out, and the order
     * of the result is not defined. The default calls findById once per id:
     * the real adapter overrides it with one query.
     */
    default List<Entity> findAllById(Collection<UUID> ids) {
        return ids.stream().distinct().map(this::findById).flatMap(Optional::stream).toList();
    }

    /**
     * Used by the deduplication of quick add (UC1, step 6):
     * search that ignores case and accents, to find an Entity already
     * cataloged before creating a duplicate. The exact spelling wins.
     */
    Optional<Entity> findByTypeAndTitle(UUID entityTypeId, String title);

    /** Used to refresh a client after a bulk import (e.g. BGG collection). */
    List<Entity> findAllByType(UUID entityTypeId);

    /** Used by the delete guard of an EntityType (we do not load the Entity just to count). */
    boolean existsByType(UUID entityTypeId);

    /**
     * Cross-cutting search on the collection (UC4, step 1/6 of the
     * design: "instant cross-cutting search"). entityTypeId and
     * tagId are optional filters (null = no filter on this criterion).
     */
    List<Entity> search(String titleQuery, UUID entityTypeId, UUID tagId);

    /**
     * Counts the volumes, of every work, linked to this manga edition. The
     * default reads the whole catalogue: the real adapter overrides it with one
     * count query.
     */
    default long countVariantsOfMangaEdition(UUID mangaEditionId) {
        return search(null, null, null).stream()
                .flatMap(entity -> entity.variants().stream())
                .filter(variant -> mangaEditionId.equals(variant.mangaEditionId()))
                .count();
    }

    /** What carries a barcode. @param variantId the precise volume, or null for the whole work */
    record Coded(UUID entityId, UUID variantId) {
    }

    /**
     * The works and volumes that carry this code ({@link Barcodes#normalize}). The default reads the whole
     * catalogue: the real adapter overrides it with one query, which stops at two.
     */
    default List<Coded> findByCode(String code) {
        return search(null, null, null).stream().flatMap(work -> Stream.concat(
                work.variants().stream().filter(v -> code.equals(v.attributes().get(Barcodes.ATTRIBUTE)))
                        .map(v -> new Coded(work.id(), v.id())),
                Stream.of(work).filter(w -> code.equals(w.attributes().get(Barcodes.ATTRIBUTE)))
                        .map(w -> new Coded(w.id(), null)))).toList();
    }

    void deleteById(UUID id);
}
