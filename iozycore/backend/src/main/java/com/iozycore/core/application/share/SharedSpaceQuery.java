package com.iozycore.core.application.share;

import com.iozycore.core.application.insights.SeriesProgressGateway;
import com.iozycore.core.application.share.SharedSpace.SharedCollectionItem;
import com.iozycore.core.application.share.SharedSpace.SharedFavorite;
import com.iozycore.core.application.share.SharedSpace.SharedMoment;
import com.iozycore.core.application.share.SharedSpace.SharedTierList;
import com.iozycore.core.application.share.SharedSpace.SharedTierRow;
import com.iozycore.core.application.share.SharedSpace.SharedUniverse;
import com.iozycore.core.application.share.SharedSpace.SharedWishlistItem;
import com.iozycore.core.domain.catalog.Entity;
import com.iozycore.core.domain.catalog.EntityRepository;
import com.iozycore.core.domain.catalog.EntityType;
import com.iozycore.core.domain.catalog.EntityTypeRepository;
import com.iozycore.core.domain.experience.Experience;
import com.iozycore.core.domain.experience.ExperienceRepository;
import com.iozycore.core.domain.insights.CollectionProgress;
import com.iozycore.core.domain.ownership.Ownership;
import com.iozycore.core.domain.ownership.OwnershipRepository;
import com.iozycore.core.domain.tierlist.Rank;
import com.iozycore.core.domain.tierlist.TierList;
import com.iozycore.core.domain.tierlist.TierListItem;
import com.iozycore.core.domain.tierlist.TierListItemRepository;
import com.iozycore.core.domain.tierlist.TierListRepository;
import com.iozycore.core.domain.wishlist.WishlistEntry;
import com.iozycore.core.domain.wishlist.WishlistEntryRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.*;
import java.util.function.Function;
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
    private static final String IN_PROGRESS = "IN_PROGRESS";
    /** The newest arrivals only: a page, not the history of the collection. */
    static final int RECENT_COUNT = 8;
    private static final List<Integer> BEST_RATING_FIRST = List.of(10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0);
    /** The one that carries my review comes first; the id settles a tie, as text like on the web. */
    private static final Comparator<Experience> CARRIES_MY_REVIEW = Comparator
            .comparing((Experience experience) -> !saysSomething(experience))
            .thenComparing(Experience::occurredAt, Comparator.reverseOrder())
            .thenComparing(experience -> experience.id().toString());

    private final EntityRepository entityRepository;
    private final EntityTypeRepository entityTypeRepository;
    private final OwnershipRepository ownershipRepository;
    private final WishlistEntryRepository wishlistEntryRepository;
    private final SeriesProgressGateway progressService;
    private final ExperienceRepository experienceRepository;
    private final TierListRepository tierListRepository;
    private final TierListItemRepository tierListItemRepository;

    /**
     * Everything of the current owner that a visitor may read; favorites, photo and account age come after.
     *
     * @param ratings the owner shows how they rate what they own
     */
    public SharedSpace current(boolean ratings) {
        Map<UUID, Entity> works = allWorks();
        List<Ownership> active = ownershipRepository.findAll().stream().filter(Ownership::isActive).toList();
        Set<UUID> owned = active.stream().map(Ownership::entityId).collect(Collectors.toSet());
        return new SharedSpace(sharedCollection(owned), sharedWishlist(works), List.of(), null, null,
                active.size(), inProgress(works), recentArrivals(active, works), tierLists(ratings ? ratingsOf(owned) : Map.of(), works), List.of());
    }

    /** The works whose last experience says "in progress", the latest started first. */
    private List<SharedMoment> inProgress(Map<UUID, Entity> works) {
        Map<UUID, Experience> last = experienceRepository.findAll().stream()
                .collect(Collectors.toMap(Experience::entityId, Function.identity(),
                        (a, b) -> a.occurredAt().isAfter(b.occurredAt()) ? a : b));
        return last.values().stream()
                .filter(experience -> IN_PROGRESS.equalsIgnoreCase(experience.experienceType()))
                .sorted(Comparator.comparing(Experience::occurredAt).reversed())
                .map(experience -> moment(works.get(experience.entityId()), experience.occurredAt()))
                .flatMap(Optional::stream)
                .toList();
    }

    /** One line per work, at the date of its newest copy: a series bought tome by tome comes once. */
    private List<SharedMoment> recentArrivals(List<Ownership> active, Map<UUID, Entity> works) {
        Map<UUID, LocalDate> newest = active.stream()
                .filter(ownership -> ownership.acquiredAt() != null)
                .collect(Collectors.toMap(Ownership::entityId, Ownership::acquiredAt,
                        (a, b) -> a.isAfter(b) ? a : b));
        return newest.entrySet().stream()
                .sorted(Map.Entry.<UUID, LocalDate>comparingByValue().reversed())
                .map(entry -> moment(works.get(entry.getKey()), entry.getValue()))
                .flatMap(Optional::stream)
                .limit(RECENT_COUNT)
                .toList();
    }

    /**
     * The ranking of each universe, made of the ratings when they are shown (none
     * given otherwise), then the lists the owner made; ranked works only.
     */
    private List<SharedTierList> tierLists(Map<UUID, Integer> ratings, Map<UUID, Entity> works) {
        List<SharedTierList> lists = new ArrayList<>();
        List<EntityType> types = entityTypeRepository.findAll();
        for (EntityType type : types) {
            Map<UUID, Integer> ofType = new HashMap<>(ratings);
            ofType.keySet().removeIf(id -> !works.containsKey(id) || !type.id().equals(works.get(id).entityTypeId()));
            addIfRanked(lists, type.label(), ofType, BEST_RATING_FIRST, works);
        }
        List<TierList> custom = new ArrayList<>();
        types.forEach(type -> custom.addAll(tierListRepository.findByEntityTypeId(type.id())));
        custom.addAll(tierListRepository.findAllUniversesLists());
        // shortcut: one query per list on an open path; fine for a personal instance, batch it if lists grow to hundreds.
        for (TierList list : custom) {
            Map<UUID, Rank> ranks = new HashMap<>();
            for (TierListItem item : tierListItemRepository.findByTierListId(list.id())) {
                item.rank().ifPresent(rank -> ranks.put(item.entityId(), rank));
            }
            addIfRanked(lists, list.name(), ranks, List.of(Rank.values()), works);
        }
        return lists;
    }

    /**
     * The rating each work shows on its page, by the rule of the web (myReviewOf): the
     * latest experience of the WHOLE work that says something, or else the latest.
     */
    private Map<UUID, Integer> ratingsOf(Set<UUID> owned) {
        Map<UUID, Experience> mine = experienceRepository.findAll().stream()
                .filter(experience -> experience.variantId().isEmpty() && owned.contains(experience.entityId()))
                .collect(Collectors.toMap(Experience::entityId, Function.identity(),
                        (a, b) -> CARRIES_MY_REVIEW.compare(a, b) <= 0 ? a : b));
        Map<UUID, Integer> ratings = new HashMap<>();
        mine.forEach((id, experience) -> experience.rating().ifPresent(rating -> ratings.put(id, rating)));
        return ratings;
    }

    private static boolean saysSomething(Experience experience) {
        return experience.rating().isPresent() || (experience.comment() != null && !experience.comment().isEmpty());
    }

    private static <R> void addIfRanked(List<SharedTierList> lists, String name, Map<UUID, R> ranks,
                                        List<R> bestFirst, Map<UUID, Entity> works) {
        List<SharedTierRow> rows = new ArrayList<>();
        for (R rank : bestFirst) {
            List<SharedFavorite> ranked = ranks.entrySet().stream()
                    .filter(entry -> entry.getValue().equals(rank))
                    .map(entry -> works.get(entry.getKey()))
                    .filter(Objects::nonNull)
                    .sorted(Comparator.comparing(Entity::title, String.CASE_INSENSITIVE_ORDER))
                    .map(work -> new SharedFavorite(work.id(), work.title(), coverOf(work)))
                    .toList();
            if (!ranked.isEmpty()) rows.add(new SharedTierRow(rank.toString(), ranked));
        }
        if (!rows.isEmpty()) lists.add(new SharedTierList(name, rows));
    }

    private static Optional<SharedMoment> moment(Entity work, LocalDate date) {
        return Optional.ofNullable(work).map(w -> new SharedMoment(w.id(), w.title(), coverOf(w), date));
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
    private List<SharedUniverse> sharedCollection(Set<UUID> owned) {
        Map<UUID, CollectionProgress> progressByEntity = progressService.computeAll().stream()
                .collect(Collectors.toMap(CollectionProgress::entityId, p -> p));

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
                universes.add(new SharedUniverse(type.label(), type.code(), type.colorKey(), items));
            }
        }
        return universes;
    }

    /**
     * The wishes. No ownership is required or consulted: a wished work most
     * often has no copy. A work both owned and wished appears in both sections -
     * these are two different intentions, not a duplicate.
     */
    private List<SharedWishlistItem> sharedWishlist(Map<UUID, Entity> worksById) {
        // The works are loaded IN ONE GO (one query per universe), not one query
        // per wish: this path is not authenticated and anyone can call it again
        // as many times as they want.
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
