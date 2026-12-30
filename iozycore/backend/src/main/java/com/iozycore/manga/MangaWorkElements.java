package com.iozycore.manga;

import com.iozycore.core.application.work.WorkElementsSource;
import com.iozycore.core.domain.catalog.Entity;
import com.iozycore.core.domain.catalog.EntityType;
import com.iozycore.core.domain.catalog.Variant;
import com.iozycore.core.domain.insights.CollectionProgress;
import com.iozycore.core.domain.insights.CollectionProgress.EditionProgress;
import com.iozycore.core.domain.insights.ReleaseDate;
import com.iozycore.core.domain.insights.ReleaseEntry;
import com.iozycore.core.domain.ownership.Ownership;
import com.iozycore.core.domain.shared.TexteRecherche;
import com.iozycore.core.domain.wishlist.WishlistEntry;
import com.iozycore.core.domain.work.DefaultWorkElements;
import com.iozycore.core.domain.work.WorkElement;
import com.iozycore.core.domain.work.WorkElements;
import com.iozycore.core.domain.work.WorkElementsContext;
import com.iozycore.manga.domain.followededition.FollowedEdition;
import com.iozycore.manga.domain.followededition.FollowedEditionRepository;
import com.iozycore.manga.insights.CollectionProgressService;
import com.iozycore.manga.metadata.StoredVolumeSearch;
import com.iozycore.manga.metadata.TomeSearchService;
import com.iozycore.manga.metadata.VolumeCandidate;
import com.iozycore.manga.metadata.VolumeSearchCacheRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.TreeSet;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * The elements of a manga series: its volumes, in ONE edition - the facade of
 * the manga module towards the works read model of the core.
 *
 * <h2>Which edition</h2>
 * The followed edition when there is one; otherwise the one with the most owned
 * volumes; otherwise the fullest one in the catalog (the order of
 * {@link CollectionProgressService}).
 *
 * <h2>Which volumes</h2>
 * From 1 to the highest number known: the total of the edition
 * ({@code manga_edition.total_volumes}), a catalogued or owned volume, or an
 * announced one. A number in that range that nobody catalogued is a known gap:
 * published (a later volume exists) and not owned. When the total is not filled
 * in, it stays unknown: the series counts what it can see, nothing more.
 *
 * <h2>The state of a volume</h2>
 * Owned (an active ownership), wanted (a wish on that volume), announced (its
 * release is ahead, from the stored volume search) or missing.
 *
 * <h2>The cover of a volume</h2>
 * Its own when it is catalogued with one; otherwise the one the stored volume
 * search found for that number in the same edition (owner, 2026-12-30: never two
 * editions in one grid); otherwise the one of its release. Never the cover of
 * another number. A row stored without author may be a homonym
 * (Batch 126): it lends no cover.
 */
@Component
@RequiredArgsConstructor
public class MangaWorkElements implements WorkElementsSource {

    /** A number beyond this is a typing slip (a year typed as a volume): its gaps are not filled. */
    static final int MAX_FILLED_VOLUMES = 500;

    private final CollectionProgressService progressService;
    private final FollowedEditionRepository followedEditionRepository;
    private final VolumeSearchCacheRepository volumeSearchCacheRepository;

    @Override
    public boolean supports(EntityType entityType) {
        return "MANGA".equals(entityType.code());
    }

    @Override
    public List<WorkElements> elementsOf(WorkElementsContext context) {
        if (context.works().isEmpty()) {
            return List.of();
        }
        Map<UUID, CollectionProgress> progressByWork = progressService
                .computeFor(context.works(), context.activeOwnerships()).stream()
                .collect(Collectors.toMap(CollectionProgress::entityId, Function.identity(), (a, b) -> a));
        Map<UUID, String> followedByWork = followedEditionRepository
                .findByEntityIdIn(context.works().stream().map(Entity::id).toList()).stream()
                .collect(Collectors.toMap(FollowedEdition::entityId, FollowedEdition::editionName, (a, b) -> a));
        Map<UUID, List<Ownership>> ownerships = context.ownershipsByWork();
        Map<UUID, List<WishlistEntry>> wishes = context.wishesByWork();
        Map<UUID, List<ReleaseEntry>> releases = context.releasesByWork();
        // The stored volume searches of all the series, in one read.
        Map<String, StoredVolumeSearch> storedByKey = volumeSearchCacheRepository
                .findAllByEntityTypeIdAndSeriesTitleIn(context.entityType().id(), context.works().stream()
                        .map(series -> TexteRecherche.normaliser(series.title())).collect(Collectors.toSet()))
                .stream()
                .filter(stored -> !stored.author().isBlank())
                .collect(Collectors.toMap(StoredVolumeSearch::key, Function.identity(), (a, b) -> a));

        List<WorkElements> result = new ArrayList<>();
        for (Entity series : context.works()) {
            List<VolumeCandidate> found = foundVolumesOf(series, storedByKey);
            CollectionProgress progress = progressByWork.get(series.id());
            List<EditionProgress> editions = progress == null ? List.of() : editionsOf(progress, found);
            Optional<EditionProgress> asked = context.edition() == null ? Optional.empty()
                    : named(editions, context.edition());
            EditionProgress edition = asked
                    .or(() -> Optional.ofNullable(progress).flatMap(p -> chosenEdition(p, followedByWork.get(series.id()))))
                    .orElse(null);
            volumesOf(series, edition, asked.isPresent(),
                    ownerships.getOrDefault(series.id(), List.of()),
                    wishes.getOrDefault(series.id(), List.of()),
                    releases.getOrDefault(series.id(), List.of()), context.today(),
                    found)
                    .map(elements -> edition == null ? elements : new WorkElements(elements.entityId(),
                            elements.elements(), elements.totalCount(), elements.origin(),
                            editions.stream().map(EditionProgress::editionName).toList(), edition.editionName()))
                    .ifPresent(result::add);
        }
        return result;
    }

    /**
     * The editions of the catalog, then the ones only the volume search knows, fullest first: nobody added
     * a volume of them yet. None while the catalog has no volume: the page then asks which ones are owned.
     */
    private static List<EditionProgress> editionsOf(CollectionProgress progress, List<VolumeCandidate> found) {
        if (progress.editions().isEmpty()) {
            return List.of();
        }
        Map<String, List<VolumeCandidate>> foundByKey = found.stream()
                .filter(candidate -> candidate.edition() != null && !candidate.edition().isBlank()
                        && !TomeSearchService.EDITION_INCONNUE.equals(candidate.edition()))
                .collect(Collectors.groupingBy(candidate -> VolumeCandidate.editionKey(candidate.edition()),
                        LinkedHashMap::new, Collectors.toList()));
        progress.editions().forEach(edition -> foundByKey.remove(VolumeCandidate.editionKey(edition.editionName())));
        List<EditionProgress> editions = new ArrayList<>(progress.editions());
        foundByKey.values().stream()
                .sorted(Comparator.comparing((List<VolumeCandidate> volumes) -> volumes.size()).reversed())
                .map(volumes -> volumes.get(0).edition())
                .forEach(name -> editions.add(new EditionProgress(name, List.of(name), List.of(), List.of(), null)));
        return editions;
    }

    private static Optional<EditionProgress> named(List<EditionProgress> editions, String name) {
        String key = VolumeCandidate.editionKey(name);
        return editions.stream().filter(e -> VolumeCandidate.editionKey(e.editionName()).equals(key)).findFirst();
    }

    static Optional<EditionProgress> chosenEdition(CollectionProgress progress, String followedEdition) {
        List<EditionProgress> editions = progress.editions();
        if (editions.isEmpty()) {
            return Optional.empty();
        }
        if (followedEdition != null && !followedEdition.isBlank()) {
            Optional<EditionProgress> match = named(editions, followedEdition);
            if (match.isPresent()) {
                return match;
            }
        }
        // The list comes fullest first: on equal owned counts, the fullest edition wins.
        EditionProgress best = editions.get(0);
        for (EditionProgress candidate : editions) {
            if (candidate.ownedCount() > best.ownedCount()) {
                best = candidate;
            }
        }
        return Optional.of(best);
    }

    /**
     * The volumes of the chosen edition, then what has no volume number: the
     * series as a whole (a copy or a wish tied to no volume) and an unnumbered
     * volume that is owned or wished. Nothing the collector has is dropped.
     * Empty when nothing is numbered and nothing is held: the core default then
     * says what the series is made of.
     *
     * @param asked the edition was asked for: every volume the search knows of it shows, owned or not
     */
    private static Optional<WorkElements> volumesOf(Entity series, EditionProgress edition, boolean asked,
                                                    List<Ownership> activeOwnerships, List<WishlistEntry> wishes,
                                                    List<ReleaseEntry> releases, LocalDate today,
                                                    List<VolumeCandidate> found) {
        List<String> sourceEditions = edition == null ? List.of() : edition.sourceEditions();
        String editionName = edition == null ? "" : VolumeCandidate.editionKey(edition.editionName());
        Integer total = edition == null ? null : edition.totalVolumes();

        Map<Integer, Variant> variantByNumber = new HashMap<>();
        for (Variant variant : series.variants()) {
            Integer number = DefaultWorkElements.numberOf(variant.attributes());
            if (number != null && sourceEditions.contains(editionOf(variant))) {
                // The same number can be catalogued twice (with an edition, and without): owned first, then wished.
                variantByNumber.merge(number, variant, (kept, other) -> holding(other, activeOwnerships, wishes)
                        > holding(kept, activeOwnerships, wishes) ? other : kept);
            }
        }
        Map<Integer, ReleaseEntry> releaseByNumber = new HashMap<>();
        for (ReleaseEntry entry : releases) {
            if (entry.volumeNumber() == null) {
                continue;
            }
            boolean sameEdition = editionName.isEmpty()
                    || VolumeCandidate.editionKey(entry.editionName())
                    .equals(editionName);
            if (sameEdition) {
                releaseByNumber.merge(entry.volumeNumber(), entry,
                        (a, b) -> a.date().compareTo(b.date()) <= 0 ? a : b);
            }
        }

        // The cover the volume search found for each number, in this edition only.
        Map<Integer, String> foundCoverByNumber = new HashMap<>();
        for (VolumeCandidate candidate : TomeSearchService.ofOneEdition(found, editionName)) {
            if (candidate.imageUrl() != null && !candidate.imageUrl().isBlank()) {
                foundCoverByNumber.put(candidate.volumeNumber(), candidate.imageUrl());
            }
        }

        TreeSet<Integer> numbers = new TreeSet<>();
        numbers.addAll(variantByNumber.keySet());
        numbers.addAll(releaseByNumber.keySet());
        if (asked) {
            found.stream()
                    .filter(candidate -> candidate.volumeNumber() > 0
                            && VolumeCandidate.editionKey(candidate.edition()).equals(editionName)
                            && EditionTotalRule.isOut(candidate.releaseDate(), today))
                    .forEach(candidate -> numbers.add(candidate.volumeNumber()));
        }
        int highest = Math.max(total == null ? 0 : total, numbers.isEmpty() ? 0 : numbers.last());
        boolean gapsAreVolumes = total != null || !VolumeCandidate.isForSomeVolumes(editionName);
        if (gapsAreVolumes && highest <= MAX_FILLED_VOLUMES) {
            for (int number = 1; number <= highest; number++) {
                numbers.add(number);
            }
        }

        String workCover = WorkElementsContext.coverOf(series.attributes());
        List<WorkElement> elements = new ArrayList<>();
        for (int number : numbers) {
            Variant variant = variantByNumber.get(number);
            ReleaseEntry release = releaseByNumber.get(number);
            Optional<Ownership> ownership = variant == null ? Optional.empty() : activeOwnerships.stream()
                    .filter(o -> o.variantId().filter(variant.id()::equals).isPresent())
                    .findFirst();
            boolean wanted = variant != null && wishes.stream()
                    .anyMatch(w -> w.variantId().filter(variant.id()::equals).isPresent());
            ReleaseDate date = release != null ? release.date()
                    : variant == null ? null : ReleaseDate.parse(variant.attributes().get("releaseDate")).orElse(null);
            String cover = variant != null && WorkElementsContext.coverOf(variant.attributes()) != null
                    ? WorkElementsContext.coverOf(variant.attributes())
                    : foundCoverByNumber.containsKey(number) ? foundCoverByNumber.get(number)
                    // The calendar shows the cover of the work on a volume that has none: not here.
                    : release == null || Objects.equals(release.coverImageUrl(), workCover) ? null : release.coverImageUrl();
            elements.add(new WorkElement("volume-" + number, "Tome " + number, number, cover,
                    WorkElement.stateOf(ownership.isPresent(), wanted, date, today), date,
                    variant == null ? null : variant.id(), ownership.map(Ownership::id).orElse(null)));
        }
        elements.sort(Comparator.comparing(WorkElement::number));
        if (elements.isEmpty()) {
            return Optional.empty();
        }

        List<WorkElement> unnumbered = new ArrayList<>();
        List<Ownership> wholeCopies = DefaultWorkElements.wholeWorkCopies(activeOwnerships);
        if (!wholeCopies.isEmpty() || wishes.stream().anyMatch(w -> w.variantId().isEmpty())) {
            unnumbered.add(DefaultWorkElements.wholeWork(series, wholeCopies, wishes, releases, today));
        }
        series.variants().stream()
                .filter(variant -> DefaultWorkElements.numberOf(variant.attributes()) == null)
                .filter(variant -> isHeld(variant, activeOwnerships, wishes))
                .map(variant -> DefaultWorkElements.ofVariant(variant, activeOwnerships, wishes, today))
                .sorted(DefaultWorkElements.DISPLAY_ORDER)
                .forEach(unnumbered::add);
        elements.addAll(unnumbered);
        return Optional.of(new WorkElements(series.id(), elements,
                total == null ? null : total + unnumbered.size()));
    }

    private static int holding(Variant variant, List<Ownership> activeOwnerships, List<WishlistEntry> wishes) {
        return isHeld(variant, activeOwnerships, List.of()) ? 2 : isHeld(variant, List.of(), wishes) ? 1 : 0;
    }

    private static boolean isHeld(Variant variant, List<Ownership> activeOwnerships, List<WishlistEntry> wishes) {
        return activeOwnerships.stream().anyMatch(o -> o.variantId().filter(variant.id()::equals).isPresent())
                || wishes.stream().anyMatch(w -> w.variantId().filter(variant.id()::equals).isPresent());
    }

    private static String editionOf(Variant variant) {
        Object value = variant.attributes().get("edition");
        return value instanceof String s ? s.trim() : "";
    }

    private static List<VolumeCandidate> foundVolumesOf(Entity series, Map<String, StoredVolumeSearch> storedByKey) {
        Object mangaka = series.attributes().get("mangaka");
        String author = mangaka instanceof String text ? text : "";
        StoredVolumeSearch stored = storedByKey.get(StoredVolumeSearch.key(TexteRecherche.normaliser(series.title()),
                TexteRecherche.normaliser(author)));
        return stored == null ? List.of() : stored.volumes();
    }
}
