package com.iozycore.core.domain.purchase;

import com.iozycore.core.domain.ownership.Ownership;

import java.math.BigDecimal;
import java.util.List;

/**
 * What the collector paid for the collection as it stands ("Mes manques",
 * "Déjà payé pour ta collection").
 *
 * <h2>Which copies</h2>
 * The copies owned today only: a sold or lost copy is no longer part of the
 * collection. A copy without a price is counted apart ({@link #unpricedCount}),
 * never guessed, so the screen can say the sum is partial.
 */
public record CollectionSpending(BigDecimal spent, int pricedCount, int unpricedCount) {

    public static CollectionSpending of(List<Ownership> ownerships) {
        BigDecimal spent = BigDecimal.ZERO;
        int priced = 0;
        int unpriced = 0;
        for (Ownership ownership : ownerships) {
            if (!ownership.isActive()) {
                continue;
            }
            if (ownership.purchasePrice().isPresent()) {
                spent = spent.add(ownership.purchasePrice().get());
                priced++;
            } else {
                unpriced++;
            }
        }
        return new CollectionSpending(spent, priced, unpriced);
    }
}
