package com.iozycore.core.application;

import com.iozycore.core.domain.ownership.Ownership;
import com.iozycore.core.domain.ownership.OwnershipRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.UUID;
import java.util.function.Consumer;

/**
 * Use cases of the copies (UC2): status changes (sold, lost, back in the
 * collection). The deletion has its own rules, see {@link OwnershipDeletionService}.
 */
@Service
@RequiredArgsConstructor
public class OwnershipService {

    private final OwnershipRepository ownershipRepository;

    /** The copies of a work, or all of them when {@code entityId} is null. */
    public List<Ownership> list(UUID entityId) {
        return entityId != null ? ownershipRepository.findByEntityId(entityId) : ownershipRepository.findAll();
    }

    @Transactional
    public Ownership markSold(UUID id) {
        return change(id, Ownership::markSold);
    }

    @Transactional
    public Ownership markLost(UUID id) {
        return change(id, Ownership::markLost);
    }

    /** Undoes "sold" or "lost". The domain refuses it for an active copy (409). */
    @Transactional
    public Ownership restore(UUID id) {
        return change(id, Ownership::restore);
    }

    /** The console of this copy, said or corrected by its owner. */
    @Transactional
    public Ownership updatePlatform(UUID id, String platform) {
        return change(id, ownership -> ownership.updatePlatform(platform));
    }

    private static final BigDecimal MAX_PRICE = new BigDecimal("100000");

    /**
     * What this copy cost, said after the fact ("Ajouter le prix" after "Je l'ai").
     * {@code null} clears it.
     *
     * @throws IllegalArgumentException the price is negative or absurdly high
     */
    @Transactional
    public Ownership updatePurchasePrice(UUID id, BigDecimal price) {
        if (price != null && (price.signum() < 0 || price.compareTo(MAX_PRICE) > 0)) {
            throw new IllegalArgumentException("Un prix entre 0 et 100 000 €");
        }
        BigDecimal cents = price == null ? null : price.setScale(2, RoundingMode.HALF_UP);
        return change(id, ownership -> ownership.updatePurchasePrice(cents));
    }

    private Ownership change(UUID id, Consumer<Ownership> transition) {
        Ownership ownership = ownershipRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Ownership introuvable : " + id));
        transition.accept(ownership);
        return ownershipRepository.save(ownership);
    }
}
