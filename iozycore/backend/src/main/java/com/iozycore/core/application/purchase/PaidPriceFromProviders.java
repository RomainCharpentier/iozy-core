package com.iozycore.core.application.purchase;

import com.iozycore.core.application.insights.OwnedValueSource;
import com.iozycore.core.domain.ownership.Ownership;
import com.iozycore.core.domain.ownership.OwnershipAdded;
import com.iozycore.core.domain.ownership.OwnershipRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

/**
 * A user never types a price (owner, 2026-12-10). A copy just added is noted
 * at the new price the providers know for it, so "Déjà payé", the month's
 * spending and the budget keep working. No known price: the copy has none.
 * <p>
 * Every path that adds a copy publishes {@link OwnershipAdded}; the import
 * does not, and keeps the prices of the file it restores.
 */
@Component
@RequiredArgsConstructor
public class PaidPriceFromProviders {

    private final OwnershipRepository ownershipRepository;
    private final List<OwnedValueSource> valueSources;

    @EventListener
    public void onOwnershipAdded(OwnershipAdded event) {
        ownershipRepository.findByEntityId(event.entityId()).stream()
                .filter(ownership -> ownership.id().equals(event.ownershipId()))
                .filter(ownership -> ownership.purchasePrice().isEmpty())
                .findFirst()
                .ifPresent(ownership -> newPriceOf(ownership).ifPresent(price -> {
                    ownership.updatePurchasePrice(price);
                    ownershipRepository.save(ownership);
                }));
    }

    private Optional<BigDecimal> newPriceOf(Ownership ownership) {
        return ownership.variantId().flatMap(variantId -> valueSources.stream()
                .flatMap(source -> source.newPriceOf(ownership.entityId(), variantId).stream())
                .findFirst());
    }
}
