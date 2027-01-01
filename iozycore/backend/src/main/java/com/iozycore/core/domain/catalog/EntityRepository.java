package com.iozycore.core.domain.catalog;

import com.iozycore.core.domain.shared.Barcodes;

import java.util.Collection;
import java.util.List;
import java.util.Map;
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

    /** Every work of this title, same rule: two works can share one (see {@link SourceIds}). */
    default List<Entity> findAllByTypeAndTitle(UUID entityTypeId, String title) {
        return findByTypeAndTitle(entityTypeId, title).stream().toList();
    }

    /** The work that has this id at a source ("bggId", "822"). The real adapter overrides it with one query. */
    default Optional<Entity> findBySourceId(UUID entityTypeId, String key, String id) {
        return findAllByType(entityTypeId).stream()
                .filter(work -> id.equals(SourceIds.of(work.attributes()).get(key))).findFirst();
    }

    /** The work these attributes speak of: by its ids first, then by its title, unless the ids say it is another one. */
    default Optional<Entity> findSameWork(UUID entityTypeId, String title, Map<String, Object> attributes) {
        return SourceIds.of(attributes).entrySet().stream()
                .map(id -> findBySourceId(entityTypeId, id.getKey(), id.getValue()))
                .flatMap(Optional::stream).findFirst()
                .or(() -> findAllByTypeAndTitle(entityTypeId, title).stream()
                        .filter(work -> !SourceIds.different(work.attributes(), attributes)).findFirst());
    }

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
