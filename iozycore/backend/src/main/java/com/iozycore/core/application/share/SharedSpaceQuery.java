package com.iozycore.core.application.share;

import com.iozycore.core.application.insights.SeriesProgressGateway;
import com.iozycore.core.application.share.SharedSpace.SharedCollectionItem;
import com.iozycore.core.application.share.SharedSpace.SharedFavorite;
import com.iozycore.core.application.share.SharedSpace.NewsKind;
import com.iozycore.core.application.share.SharedSpace.Reader;
import com.iozycore.core.application.share.SharedSpace.SharedNews;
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
import com.iozycore.core.domain.experience.MyRatings;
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
    /** What a page shows, not the history of the account. */
    static final int NEWS = 9;
    /** An import is hundreds of works in one day: it must not push everything else out. */
    static final int NEWS_ADDED = 4;

    private final EntityRepository entityRepository;
    private final EntityTypeRepository entityTypeRepository;
    private final OwnershipRepository ownershipRepository;
    private final WishlistEntryRepository wishlistEntryRepository;
    private final SeriesProgressGateway progressService;
    private final ExperienceRepository experienceRepository;
    private final TierListRepository tierListRepository;
    private final TierListItemRepository tierListItemRepository;

    /**
     * Everything of the current owner that this reader may see; favorites, photo and account age come after.
     *
     * @param ratingsOpen the owner shows to anyone how they rate what they own
     */
    public SharedSpace current(Reader reader, boolean ratingsOpen) {
        Map<UUID, Entity> works = allWorks();
        List<Ownership> active = ownershipRepository.findAll().stream().filter(Ownership::isActive).toList();
        Set<UUID> owned = active.stream().map(Ownership::entityId).collect(Collectors.toSet());
        List<Experience> experiences = experienceRepository.findAll();
        Map<UUID, Integer> ratings = ratingsOpen || reader == Reader.OWNER ? MyRatings.of(experiences) : new HashMap<>();
        ratings.keySet().retainAll(owned);
        Map<UUID, LocalDate> arrivals = arrivals(active);
        return new SharedSpace(sharedCollection(owned), sharedWishlist(works), List.of(), null, null,
                active.size(), activity(arrivals, reader == Reader.OWNER ? mine(experiences) : opened(experiences, ratings, reader), works),
                List.copyOf(arrivals.keySet()), ratings, tierLists(works), List.of());
    }

    /** What happened to a work, before its title and its cover are read. */
    private record Fact(UUID entityId, NewsKind kind, Integer rating, String comment, LocalDate day) {
    }

    /** The latest first: the newest arrivals, then what was started, finished, rated or commented. */
    private static List<SharedNews> activity(Map<UUID, LocalDate> arrivals, List<Fact> lived, Map<UUID, Entity> works) {
        // One line per work and kind: a book read twice is said once.
        Map<List<Object>, Fact> latest = new HashMap<>();
        for (Fact fact : lived) {
            latest.merge(List.of(fact.entityId(), fact.kind()), fact, (a, b) -> a.day().isBefore(b.day()) ? b : a);
        }
        List<Fact> facts = new ArrayList<>(latest.values());
        arrivals.entrySet().stream().limit(NEWS_ADDED)
                .forEach(entry -> facts.add(new Fact(entry.getKey(), NewsKind.ADDED, null, null, entry.getValue())));
        return facts.stream()
                .filter(fact -> works.containsKey(fact.entityId()))
                .sorted(Comparator.comparing(Fact::day).reversed()
                        .thenComparing(fact -> works.get(fact.entityId()).title(), String.CASE_INSENSITIVE_ORDER)
                        .thenComparing(Fact::kind))
                .limit(NEWS)
                .map(fact -> {
                    Entity work = works.get(fact.entityId());
                    return new SharedNews(work.id(), work.title(), coverOf(work), fact.kind(), fact.rating(), fact.comment(), fact.day());
                })
                .toList();
    }

    /** Everything the owner wrote on whole works; a volume read is not a news. */
    private static List<Fact> mine(List<Experience> experiences) {
        return experiences.stream()
                .filter(experience -> experience.variantId().isEmpty())
                .map(experience -> new Fact(experience.entityId(), kindOf(experience), experience.rating().orElse(null),
                        written(experience), experience.occurredAt()))
                .toList();
    }

    private static NewsKind kindOf(Experience experience) {
        return switch (experience.experienceType().toUpperCase(Locale.ROOT)) {
            case IN_PROGRESS -> NewsKind.STARTED;
            case "ABANDONED" -> NewsKind.DROPPED;
            case "FINISHED" -> NewsKind.FINISHED;
            default -> {
                if (experience.rating().isPresent()) yield NewsKind.RATED;
                if (written(experience) != null) yield NewsKind.COMMENTED;
                yield "PLAYED".equalsIgnoreCase(experience.experienceType()) ? NewsKind.PLAYED : NewsKind.FINISHED;
            }
        };
    }

    private static String written(Experience experience) {
        return experience.comment() == null || experience.comment().isBlank() ? null : experience.comment();
    }

    /**
     * What someone else may read: what is in progress now, the ratings when they are
     * shown, and for a friend the comments opened to friends, their rating with them.
     * Nothing else says an experience exists.
     */
    private static List<Fact> opened(List<Experience> experiences, Map<UUID, Integer> ratings, Reader reader) {
        List<Fact> facts = new ArrayList<>();
        experiences.stream()
                .collect(Collectors.toMap(Experience::entityId, Function.identity(),
                        (a, b) -> a.occurredAt().isAfter(b.occurredAt()) ? a : b))
                .values().stream()
                .filter(experience -> IN_PROGRESS.equalsIgnoreCase(experience.experienceType()))
                .forEach(experience -> facts.add(new Fact(experience.entityId(), NewsKind.STARTED, null, null, experience.occurredAt())));
        MyRatings.reviews(experiences).forEach((work, review) -> {
            String comment = reader == Reader.FRIEND && review.isShared() ? written(review) : null;
            Integer rating = comment != null ? review.rating().orElse(null) : ratings.get(work);
            if (rating != null || comment != null) {
                facts.add(new Fact(work, rating != null ? NewsKind.RATED : NewsKind.COMMENTED, rating, comment, review.occurredAt()));
            }
        });
        return facts;
    }

    /** The day of the newest copy of each work, the latest first; a work without a date is left out. */
    private static Map<UUID, LocalDate> arrivals(List<Ownership> active) {
        Map<UUID, LocalDate> newest = active.stream()
                .filter(ownership -> ownership.acquiredAt() != null)
                .collect(Collectors.toMap(Ownership::entityId, Ownership::acquiredAt,
                        (a, b) -> a.isAfter(b) ? a : b));
        Map<UUID, LocalDate> ordered = new LinkedHashMap<>();
        newest.entrySet().stream()
                .sorted(Map.Entry.<UUID, LocalDate>comparingByValue().reversed())
                .forEach(entry -> ordered.put(entry.getKey(), entry.getValue()));
        return ordered;
    }

    /** The lists the owner made; ranked works only. */
    private List<SharedTierList> tierLists(Map<UUID, Entity> works) {
        List<TierList> custom = new ArrayList<>();
        entityTypeRepository.findAll().forEach(type -> custom.addAll(tierListRepository.findByEntityTypeId(type.id())));
        custom.addAll(tierListRepository.findAllUniversesLists());
        List<SharedTierList> lists = new ArrayList<>();
        // shortcut: one query per list on an open path; fine for a personal instance, batch it if lists grow to hundreds.
        for (TierList list : custom) {
            Map<UUID, Rank> ranks = new HashMap<>();
            for (TierListItem item : tierListItemRepository.findByTierListId(list.id())) {
                item.rank().ifPresent(rank -> ranks.put(item.entityId(), rank));
            }
            addIfRanked(lists, list.name(), ranks, works);
        }
        return lists;
    }

    private static void addIfRanked(List<SharedTierList> lists, String name, Map<UUID, Rank> ranks,
                                    Map<UUID, Entity> works) {
        List<SharedTierRow> rows = new ArrayList<>();
        for (Rank rank : Rank.values()) {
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
