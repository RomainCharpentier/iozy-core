package com.iozycore.core.domain.insights;

import java.math.BigDecimal;

/**
 * The two prices of one item of a work (owner, 2026-12-10): for a manga, one
 * volume of an edition. {@code group} names the edition ({@code ''} for the
 * volumes without one), like {@link CollectionProgress.EditionProgress}.
 *
 * @param newPrice   the new price of one item; null when nobody knows it
 * @param usedPrice  the second-hand price of one item, from the listings seen; null when there is none
 * @param ownedCount how many items of this group are owned
 */
public record UnitPrice(String group, BigDecimal newPrice, BigDecimal usedPrice, long ownedCount) {
}
