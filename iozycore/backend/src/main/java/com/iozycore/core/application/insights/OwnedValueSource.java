package com.iozycore.core.application.insights;

import com.iozycore.core.domain.insights.UnitPrice;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Extension point of the core: what is worth what is owned of a work, at the
 * new price and at the second-hand price - for a manga, the price per volume
 * of the edition multiplied by the owned volumes (Batch 133). The core adds up
 * per universe, without knowing the rule. A price nobody knows is absent,
 * never guessed.
 */
public interface OwnedValueSource {

    List<OwnedValue> valeurs();

    /** The two prices of one item of a work, per group (edition): for its page. None known: an empty list. */
    default List<UnitPrice> unitPrices(UUID entityId) {
        return List.of();
    }

    /** The new price of one variant of a work (a manga volume: its edition's), as the providers know it. */
    default Optional<BigDecimal> newPriceOf(UUID entityId, UUID variantId) {
        return Optional.empty();
    }

    /**
     * A work and what is owned of it is worth, with the number of units each value covers.
     *
     * @param valeur      the value at the new price; zero when {@code unites} is 0
     * @param occasion    the value at the second-hand price; zero when {@code unitesOccasion} is 0
     */
    record OwnedValue(UUID entityId, BigDecimal valeur, long unites, BigDecimal occasion, long unitesOccasion) {

        /** New price only: no second-hand price known. */
        public OwnedValue(UUID entityId, BigDecimal valeur, long unites) {
            this(entityId, valeur, unites, BigDecimal.ZERO, 0);
        }
    }
}
