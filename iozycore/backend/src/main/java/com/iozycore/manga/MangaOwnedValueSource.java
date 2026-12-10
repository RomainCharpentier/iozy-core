package com.iozycore.manga;

import com.iozycore.core.domain.insights.CollectionProgress;
import com.iozycore.core.application.insights.OwnedValueSource;
import com.iozycore.core.domain.insights.UnitPrice;
import com.iozycore.manga.domain.MangaEdition;
import com.iozycore.manga.domain.MangaEditionRepository;
import com.iozycore.manga.domain.deals.MarketPrice;
import com.iozycore.manga.domain.deals.MarketPriceCalculator;
import com.iozycore.manga.domain.deals.MarketPriceObservation;
import com.iozycore.manga.domain.deals.MarketPriceObservationRepository;
import com.iozycore.manga.insights.CollectionProgressService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * What the volumes the user owns are worth, twice: at the new price (the new
 * price per volume of the edition) and at the second-hand price (the median
 * per volume of the listings seen for this edition, the same figure as the
 * purchase analysis). Each is multiplied by the owned volumes of the edition.
 * A volume found second-hand for 2 EUR is worth what this volume is worth
 * (logic extracted from StatsService in Batch 133).
 *
 * <p>The second-hand price comes from real listings only: never the
 * theoretical discount nor an AI estimate. An edition without listings has no
 * second-hand value, and says so through its count.
 */
@Component
@RequiredArgsConstructor
public class MangaOwnedValueSource implements OwnedValueSource {

    private final MangaEditionRepository mangaEditionRepository;
    private final CollectionProgressService progressService;
    private final MarketPriceObservationRepository observationRepository;
    private final MarketPriceCalculator marketPriceCalculator = new MarketPriceCalculator();

    @Override
    public List<OwnedValue> valeurs() {
        Prices prices = prices(mangaEditionRepository.findAll(), observationRepository.findAll());
        List<OwnedValue> valeurs = new ArrayList<>();
        for (CollectionProgress progression : progressService.computeAll()) {
            for (CollectionProgress.EditionProgress groupe : progression.editions()) {
                String key = CollectionProgress.editionKey(progression.entityId(), groupe.editionName());
                BigDecimal newPrice = prices.newByEdition().get(key);
                BigDecimal usedPrice = prices.usedByEdition().get(key);
                long tomes = groupe.ownedVolumeNumbers().size();
                if (tomes == 0 || (newPrice == null && usedPrice == null)) {
                    continue;
                }
                BigDecimal count = BigDecimal.valueOf(tomes);
                valeurs.add(new OwnedValue(progression.entityId(),
                        newPrice == null ? BigDecimal.ZERO : newPrice.multiply(count), newPrice == null ? 0 : tomes,
                        usedPrice == null ? BigDecimal.ZERO : usedPrice.multiply(count), usedPrice == null ? 0 : tomes));
            }
        }
        return valeurs;
    }

    @Override
    public List<UnitPrice> unitPrices(UUID entityId) {
        Optional<CollectionProgress> progression = progressService.compute(entityId);
        if (progression.isEmpty()) {
            return List.of();
        }
        Prices prices = prices(mangaEditionRepository.findByEntityId(entityId), observationRepository.findAll());
        List<UnitPrice> unitPrices = new ArrayList<>();
        for (CollectionProgress.EditionProgress groupe : progression.get().editions()) {
            String key = CollectionProgress.editionKey(entityId, groupe.editionName());
            BigDecimal newPrice = prices.newByEdition().get(key);
            BigDecimal usedPrice = prices.usedByEdition().get(key);
            if (newPrice != null || usedPrice != null) {
                unitPrices.add(new UnitPrice(groupe.editionName(), newPrice, usedPrice, groupe.ownedVolumeNumbers().size()));
            }
        }
        return unitPrices;
    }

    /** The new and second-hand price of one volume, per edition key (see CollectionProgress.editionKey). */
    private record Prices(Map<String, BigDecimal> newByEdition, Map<String, BigDecimal> usedByEdition) {
    }

    private Prices prices(List<MangaEdition> editions, List<MarketPriceObservation> allObservations) {
        Map<UUID, List<MarketPriceObservation>> observationsByEdition = allObservations.stream()
                .collect(Collectors.groupingBy(MarketPriceObservation::mangaEditionId));
        Map<String, BigDecimal> newByEdition = new HashMap<>();
        Map<String, BigDecimal> usedByEdition = new HashMap<>();
        for (MangaEdition edition : editions) {
            if (edition.entityId() == null) {
                continue;
            }
            String key = CollectionProgress.editionKey(edition.entityId(), edition.editionName());
            if (edition.retailPriceNewPerVolume() != null) {
                newByEdition.put(key, edition.retailPriceNewPerVolume());
            }
            List<MarketPriceObservation> observations = observationsByEdition.getOrDefault(edition.id(), List.of());
            if (!observations.isEmpty()) {
                MarketPrice market = marketPriceCalculator.computePerVolume(edition, observations);
                if (market.observationCount() > 0) {
                    usedByEdition.put(key, market.observedMedian());
                }
            }
        }
        return new Prices(newByEdition, usedByEdition);
    }
}
