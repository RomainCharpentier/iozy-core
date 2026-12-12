package com.iozycore.core.application.share;

import com.iozycore.core.application.insights.SeriesProgressGateway;
import com.iozycore.core.application.share.SharedSpace.SharedCollectionItem;
import com.iozycore.core.application.share.SharedSpace.SharedUniverse;
import com.iozycore.core.application.share.SharedSpace.SharedWishlistItem;
import com.iozycore.core.domain.catalog.Entity;
import com.iozycore.core.domain.catalog.EntityRepository;
import com.iozycore.core.domain.catalog.EntityType;
import com.iozycore.core.domain.catalog.EntityTypeRepository;
import com.iozycore.core.domain.insights.CollectionProgress;
import com.iozycore.core.domain.ownership.Ownership;
import com.iozycore.core.domain.ownership.OwnershipRepository;
import com.iozycore.core.domain.wishlist.WishlistEntry;
import com.iozycore.core.domain.wishlist.WishlistEntryRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.stream.Collectors;

/**
 * Reads what the public page of an account shows: the collection and the
 * wishes of the CURRENT owner. {@link PublicProfile} runs it on behalf of the
 * account named by the pseudo.
 *
 * <h2>Live view, not a photograph</h2>
 * Each call reads the collection and the wishes again as they are now. The
 * collection only shows what is REALLY owned (active Ownership); the wishes show
 * the wished works, <b>including those that are not owned</b>.
 */
@Service
@RequiredArgsConstructor
public class SharedSpaceQuery {

    private static final String COVER_IMAGE_URL = "coverImageUrl";

    private final EntityRepository entityRepository;
    private final EntityTypeRepository entityTypeRepository;
    private final OwnershipRepository ownershipRepository;
    private final WishlistEntryRepository wishlistEntryRepository;
    private final SeriesProgressGateway progressService;

    /** The collection and the wishes of the current owner, both always computed. */
    public SharedSpace current() {
        return new SharedSpace(sharedCollection(), sharedWishlist(), List.of(), null);
    }

    /** The favorite works, in the given order; a work gone from the catalog is left out. */
    public List<SharedSpace.SharedFavorite> favorites(List<UUID> entityIds) {
        Map<UUID, Entity> byId = entityRepository.findAllById(entityIds).stream()
                .collect(Collectors.toMap(Entity::id, entity -> entity, (a, b) -> a));
        return entityIds.stream()
                .map(byId::get)
                .filter(java.util.Objects::nonNull)
                .map(work -> new SharedSpace.SharedFavorite(work.id(), work.title(), coverOf(work)))
                .toList();
    }

    /** What is really owned, grouped by universe - never the plain catalog. */
    private List<SharedUniverse> sharedCollection() {
        Map<UUID, CollectionProgress> progressByEntity = progressService.computeAll().stream()
                .collect(Collectors.toMap(CollectionProgress::entityId, p -> p));
        Set<UUID> owned = ownershipRepository.findAll().stream()
                .filter(Ownership::isActive)
                .map(Ownership::entityId)
                .collect(Collectors.toSet());

        List<SharedUniverse> universes = new ArrayList<>();
        for (EntityType type : entityTypeRepository.findAll()) {
            List<SharedCollectionItem> items = entityRepository.findAllByType(type.id()).stream()
                    .filter(entity -> owned.contains(entity.id()))
                    .map(entity -> toItem(entity, progressByEntity.get(entity.id())))
                    .sorted(Comparator.comparing(SharedCollectionItem::title, String.CASE_INSENSITIVE_ORDER))
                    .collect(Collectors.toList());
            // Universe with nothing owned: absent, never an empty section
            // (same rule as My collection on the owner side).
            if (!items.isEmpty()) {
                universes.add(new SharedUniverse(type.label(), items));
            }
        }
        return universes;
    }

    /**
     * The wishes. No ownership is required or consulted: a wished work most
     * often has no copy. A work both owned and wished appears in both sections -
     * these are two different intentions, not a duplicate.
     */
    private List<SharedWishlistItem> sharedWishlist() {
        // The works are loaded IN ONE GO (one query per universe), not one query
        // per wish: this path is not authenticated and anyone can call it again
        // as many times as they want.
        Map<UUID, Entity> worksById = allWorks();
        // One line per work: a work wished volume by volume is still one wish
        // for a visitor, dated by its first one.
        Map<UUID, WishlistEntry> onePerWork = new LinkedHashMap<>();
        wishlistEntryRepository.findAll().stream()
                .sorted(Comparator.comparing(WishlistEntry::addedAt))
                .forEach(entry -> onePerWork.putIfAbsent(entry.entityId(), entry));
        return onePerWork.values().stream()
                .map(entry -> toWishlistItem(entry, worksById.get(entry.entityId())))
                .flatMap(Optional::stream)
                .sorted(Comparator.comparing(SharedWishlistItem::title, String.CASE_INSENSITIVE_ORDER))
                .collect(Collectors.toList());
    }

    private Map<UUID, Entity> allWorks() {
        Map<UUID, Entity> byId = new LinkedHashMap<>();
        for (EntityType type : entityTypeRepository.findAll()) {
            for (Entity entity : entityRepository.findAllByType(type.id())) {
                byId.put(entity.id(), entity);
            }
        }
        return byId;
    }

    /** Empty if the referenced work has disappeared: an orphan entry must not break the public view. */
    private static Optional<SharedWishlistItem> toWishlistItem(WishlistEntry entry, Entity entity) {
        return Optional.ofNullable(entity)
                .map(work -> new SharedWishlistItem(work.id(), work.title(), coverOf(work), entry.addedAt()));
    }

    private static SharedCollectionItem toItem(Entity entity, CollectionProgress progress) {
        List<String> editions = progress.editions().stream()
                .filter(e -> !e.editionName().isEmpty() && e.ownedCount() > 0)
                .map(CollectionProgress.EditionProgress::editionName)
                .sorted()
                .collect(Collectors.toList());

        // The total only makes sense attached to ONE edition: when several are
        // really collected, the progress stays without a total rather than
        // picking one at random (see dominantEdition).
        Integer totalVolumes = progress.dominantEdition() == null ? null : progress.dominantEdition().totalVolumes();

        return new SharedCollectionItem(entity.id(), entity.title(), coverOf(entity), editions,
                progress.ownedVolumeCount(), totalVolumes);
    }

    private static String coverOf(Entity entity) {
        return entity.attributes().get(COVER_IMAGE_URL) instanceof String url ? url : null;
    }
}
