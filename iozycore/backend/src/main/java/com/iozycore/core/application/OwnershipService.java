package com.iozycore.core.application;

import com.iozycore.core.domain.catalog.Entity;
import com.iozycore.core.domain.catalog.EntityRepository;
import com.iozycore.core.domain.ownership.Ownership;
import com.iozycore.core.domain.ownership.OwnershipCondition;
import com.iozycore.core.domain.ownership.OwnershipRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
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
    private final EntityRepository entityRepository;
    private final ApplicationEventPublisher eventPublisher;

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

    /**
     * Puts back a copy its owner just removed, with its date, condition, note
     * and console: the undo of a removal. The price is not taken from the
     * client (a price is never typed, owner 2026-12-10): {@code OwnershipAdded}
     * notes the new price the providers know, as for any copy added.
     */
    @Transactional
    public Ownership reinstate(UUID entityId, UUID variantId, OwnershipCondition condition, LocalDate acquiredAt,
                               String note, String platform) {
        if (entityId == null || condition == null) {
            throw new IllegalArgumentException("L'œuvre et l'état de l'exemplaire sont obligatoires");
        }
        Entity entity = entityRepository.findById(entityId)
                .orElseThrow(() -> new NotFoundException("Œuvre introuvable : " + entityId));
        if (variantId != null && entity.variants().stream().noneMatch(v -> v.id().equals(variantId))) {
            throw new IllegalArgumentException("Ce tome n'appartient pas à cette œuvre");
        }
        Ownership ownership = Ownership.acquire(entityId, variantId, condition,
                acquiredAt != null ? acquiredAt : LocalDate.now(), note);
        ownership.updatePlatform(platform);
        Ownership saved = ownershipRepository.save(ownership);
        ownership.pullDomainEvents().forEach(eventPublisher::publishEvent);
        return saved;
    }

    /** The console of this copy, said or corrected by its owner. */
    @Transactional
    public Ownership updatePlatform(UUID id, String platform) {
        return change(id, ownership -> ownership.updatePlatform(platform));
    }

    private Ownership change(UUID id, Consumer<Ownership> transition) {
        Ownership ownership = ownershipRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Ownership introuvable : " + id));
        transition.accept(ownership);
        return ownershipRepository.save(ownership);
    }
}
