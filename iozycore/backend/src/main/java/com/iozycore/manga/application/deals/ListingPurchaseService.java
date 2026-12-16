package com.iozycore.manga.application.deals;

import com.iozycore.core.application.NotFoundException;
import com.iozycore.core.application.QuickAddService;
import com.iozycore.core.application.QuickAddService.QuickAddResult;
import com.iozycore.core.domain.insights.CollectionProgress;
import com.iozycore.core.domain.insights.CollectionProgress.EditionProgress;
import com.iozycore.core.domain.catalog.Entity;
import com.iozycore.core.domain.catalog.EntityRepository;
import com.iozycore.core.domain.catalog.EntityType;
import com.iozycore.core.domain.catalog.EntityTypeRepository;
import com.iozycore.core.domain.ownership.OwnershipCondition;
import com.iozycore.core.domain.shared.TexteRecherche;
import com.iozycore.core.metadata.MetadataSearchService;
import com.iozycore.manga.domain.deals.Condition;
import com.iozycore.manga.domain.deals.ListingItem;
import com.iozycore.manga.domain.deals.PurchaseAnalysis;
import com.iozycore.manga.domain.deals.PurchaseAnalysisRepository;
import com.iozycore.manga.insights.CollectionProgressService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.TreeSet;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * "Je l'ai acheté" on an analysed listing: the volumes of the lot that are not
 * owned yet enter the collection, and share the whole cost between them.
 */
@Slf4j
@Service
public class ListingPurchaseService {

    private final PurchaseAnalysisRepository analyses;
    private final EntityRepository entities;
    private final EntityTypeRepository entityTypes;
    private final CollectionProgressService progress;
    private final MetadataSearchService metadata;
    private final QuickAddService quickAdd;
    private final TransactionTemplate transaction;

    public ListingPurchaseService(PurchaseAnalysisRepository analyses, EntityRepository entities,
                                  EntityTypeRepository entityTypes, CollectionProgressService progress,
                                  MetadataSearchService metadata, QuickAddService quickAdd,
                                  PlatformTransactionManager transactionManager) {
        this.analyses = analyses;
        this.entities = entities;
        this.entityTypes = entityTypes;
        this.progress = progress;
        this.metadata = metadata;
        this.quickAdd = quickAdd;
        this.transaction = new TransactionTemplate(transactionManager);
    }

    private record Volume(String title, Map<String, Object> attributes, int number, String edition,
                          OwnershipCondition condition) {
    }

    /**
     * @throws NotFoundException     no such analysis for this account
     * @throws IllegalStateException every volume of the lot is already owned
     */
    public List<QuickAddResult> buy(UUID analysisId) {
        PurchaseAnalysis analysis = analyses.findById(analysisId)
                .orElseThrow(() -> new NotFoundException("Analyse introuvable : " + analysisId));
        EntityType manga = entityTypes.findByCode("MANGA")
                .orElseThrow(() -> new IllegalStateException("Le type MANGA n'existe pas sur cette instance"));

        // Outside the transaction: a new series asks the sources, which can take seconds.
        List<Volume> volumes = new ArrayList<>();
        Map<String, Set<Integer>> taken = new HashMap<>();
        for (ListingItem item : analysis.listing().items()) {
            volumes.addAll(missingVolumes(manga, item, analysis.listing().condition(), taken));
        }
        if (volumes.isEmpty()) {
            throw new IllegalStateException("Tu as déjà tous les tomes de ce lot");
        }
        List<BigDecimal> prices = split(analysis.totalRealCost(), volumes.size());
        return transaction.execute(status -> {
            List<QuickAddResult> bought = new ArrayList<>(volumes.size());
            for (int i = 0; i < volumes.size(); i++) {
                Volume volume = volumes.get(i);
                bought.add(quickAdd.addNewEntityWithOwnership(manga.id(), volume.title(), volume.condition(),
                        volume.attributes(), volume.number(), volume.edition(), null, prices.get(i)));
            }
            return bought;
        });
    }

    /** What the lot really adds today: the duplicates of the analysis are as old as the analysis. */
    private List<Volume> missingVolumes(EntityType manga, ListingItem item, Condition listingCondition,
                                        Map<String, Set<Integer>> taken) {
        // By id first: the series may have been renamed since the analysis.
        Optional<Entity> series = Optional.ofNullable(item.series().knownEntityId()).flatMap(entities::findById)
                .or(() -> entities.findByTypeAndTitle(manga.id(), item.series().title()));
        String title = series.map(Entity::title).orElse(item.series().title());
        Map<String, Object> attributes = series.isPresent() ? Map.of() : attributesFromSources(manga, title);

        List<EditionProgress> editions = series.flatMap(entity -> progress.compute(entity.id()))
                .map(CollectionProgress::editions).orElse(List.of());
        String edition = editionOf(item, editions);
        // Unknown edition: any copy of the volume counts, a second one would be a guess.
        Set<Integer> owned = editions.stream()
                .filter(group -> edition == null || group.editionName().equalsIgnoreCase(edition))
                .flatMap(group -> group.ownedVolumeNumbers().stream())
                .collect(Collectors.toSet());
        // The same series can appear twice in one listing.
        Set<Integer> alreadyTaken = taken.computeIfAbsent(title + "|" + edition, key -> new TreeSet<>());

        Condition condition = item.itemConditionOverride() != null ? item.itemConditionOverride() : listingCondition;
        return new TreeSet<>(item.includedVolumes()).stream()
                .filter(number -> !owned.contains(number) && alreadyTaken.add(number))
                .map(number -> new Volume(title, attributes, number, edition, ownedCondition(condition)))
                .toList();
    }

    /** The edition named in the analysis, as the series writes it; unnamed, the only one of the series, else none. */
    private static String editionOf(ListingItem item, List<EditionProgress> editions) {
        if (!item.editionIsUnknown()) {
            String named = item.editionNameRaw().trim();
            return editions.stream().map(EditionProgress::editionName).filter(named::equalsIgnoreCase)
                    .findFirst().orElse(named);
        }
        return editions.size() == 1 && !editions.get(0).editionName().isBlank() ? editions.get(0).editionName() : null;
    }

    /** The cover and details of a series new to the catalog, on the exact title only. A silent source changes nothing. */
    private Map<String, Object> attributesFromSources(EntityType manga, String title) {
        try {
            String wanted = TexteRecherche.normaliser(title);
            return metadata.search(manga, title, true).stream()
                    .filter(candidate -> candidate.title() != null
                            && TexteRecherche.normaliser(candidate.title()).equals(wanted))
                    .findFirst()
                    .map(candidate -> {
                        Map<String, Object> attributes = new HashMap<>(candidate.attributes());
                        if (candidate.imageUrl() != null) {
                            attributes.putIfAbsent("coverImageUrl", candidate.imageUrl());
                        }
                        return attributes;
                    })
                    .orElse(new HashMap<>());
        } catch (RuntimeException e) {
            log.warn("No details for the new series \"{}\": {}", title, e.getClass().getSimpleName());
            return Map.of();
        }
    }

    static OwnershipCondition ownedCondition(Condition condition) {
        return switch (condition) {
            case MINT_SEALED -> OwnershipCondition.NEW;
            case VISIBLE_DEFECTS -> OwnershipCondition.DAMAGED;
            default -> OwnershipCondition.USED;
        };
    }

    /** Equal shares, to the cent: the first ones carry the remainder, so the sum is exactly what was paid. */
    static List<BigDecimal> split(BigDecimal total, int count) {
        long cents = total.movePointRight(2).setScale(0, RoundingMode.HALF_UP).longValueExact();
        List<BigDecimal> shares = new ArrayList<>(count);
        for (int i = 0; i < count; i++) {
            shares.add(BigDecimal.valueOf(cents / count + (i < cents % count ? 1 : 0), 2));
        }
        return shares;
    }
}
