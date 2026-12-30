package com.iozycore.core.application;

import com.iozycore.core.domain.catalog.Entity;
import com.iozycore.core.domain.catalog.EntityRepository;
import com.iozycore.core.domain.catalog.EntityType;
import com.iozycore.core.domain.catalog.EntityTypeRepository;
import com.iozycore.core.domain.experience.Experience;
import com.iozycore.core.domain.experience.ExperienceRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/** Use cases of the lived experiences (UC3), independent of ownership. */
@Service
@RequiredArgsConstructor
public class ExperienceService {

    private final ExperienceRepository experienceRepository;
    private final EntityRepository entityRepository;
    private final EntityTypeRepository entityTypeRepository;
    private final CatalogEntityResolver catalogEntityResolver;

    /**
     * Records an experience, without requiring ownership. An unknown work is a
     * bad request (400), not a missing page: the body references it (Batch 28).
     */
    @Transactional
    public Experience record(UUID entityId, UUID variantId, String experienceType, LocalDate occurredAt,
                             Integer rating, String comment, boolean shared) {
        Entity entity = entityRepository.findById(entityId)
                .orElseThrow(() -> new IllegalArgumentException("Œuvre introuvable."));
        // A work always has a known type: a missing one is a server defect (500).
        EntityType entityType = entityTypeRepository.findById(entity.entityTypeId()).orElseThrow();
        if (!entityType.allows(experienceType)) {
            throw new IllegalArgumentException("Type d'expérience '%s' non autorisé pour le type '%s'"
                    .formatted(experienceType, entityType.code()));
        }
        if (variantId != null && entity.variants().stream().noneMatch(v -> v.id().equals(variantId))) {
            throw new IllegalArgumentException("Élément introuvable dans cette œuvre.");
        }
        Experience experience = Experience.record_(entityId, variantId, experienceType, occurredAt, rating, comment);
        experience.share(shared);
        return experienceRepository.save(experience);
    }

    /**
     * "Already read": the account knows this work without owning it. The catalog page is
     * created when it is missing, never an ownership nor a wish.
     */
    @Transactional
    public Experience recordKnownWork(UUID entityTypeId, String title, Map<String, Object> attributes,
                                      String experienceType, LocalDate occurredAt, Integer rating) {
        EntityType type = entityTypeId == null ? null : entityTypeRepository.findById(entityTypeId).orElse(null);
        if (type == null || title == null || title.isBlank()) {
            throw new IllegalArgumentException("Il faut le titre et la catégorie de l'œuvre.");
        }
        UUID entityId = catalogEntityResolver.resolveOrCreate(entityTypeId, title, attributes).entity().id();
        return record(entityId, null, experienceType, occurredAt, rating, null, false);
    }

    /**
     * Replaces the rating, the comment and whether friends read them, as they are, null included. The 0-10
     * bound lives in the domain (Experience.updateRating); its refusal is a 400.
     */
    @Transactional
    public Experience update(UUID id, Integer rating, String comment, boolean shared) {
        Experience experience = experienceRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Expérience introuvable."));
        experience.updateRating(rating);
        experience.updateComment(comment);
        experience.share(shared);
        return experienceRepository.save(experience);
    }

    /** Idempotent. */
    @Transactional
    public void delete(UUID id) {
        experienceRepository.deleteById(id);
    }

    /** The experiences of a work, or all of the account when {@code entityId} is null. */
    public List<Experience> ofEntity(UUID entityId) {
        return entityId != null ? experienceRepository.findByEntityId(entityId) : experienceRepository.findAll();
    }
}
