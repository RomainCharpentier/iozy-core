package com.iozycore.core.application;

import com.iozycore.core.application.QuickAddService.QuickAddResult;
import com.iozycore.core.application.review.WorkReviewService;
import com.iozycore.core.domain.catalog.Entity;
import com.iozycore.core.domain.catalog.EntityRepository;
import com.iozycore.core.domain.catalog.SourceIds;
import com.iozycore.core.domain.ownership.OwnershipCondition;
import com.iozycore.core.domain.work.WorkRemarks;
import com.iozycore.core.metadata.CoverImageCheck;
import com.iozycore.core.metadata.MetadataDetailsService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;

/**
 * Use cases of a catalog work (Series): quick add, reading, fixing its
 * attributes and title, completing a volume.
 */
@Service
@RequiredArgsConstructor
public class EntityService {

    private static final String COVER_IMAGE_URL = "coverImageUrl";

    private final EntityRepository entityRepository;
    private final EntityTypeLookup entityTypeLookup;
    private final QuickAddService quickAddService;
    private final MetadataDetailsService metadataDetailsService;
    private final List<CoverImageCheck> coverChecks;
    private final WorkReviewService workReviews;
    private final TransactionTemplate transaction;
    private final List<EditionLinker> editionLinkers;

    /** Where the attributes of a PATCH come from. */
    public enum AttributeOrigin {
        /** Typed by the user: each key is marked as typed by hand. */
        MANUAL,
        /** Returned by a provider: only writes the keys NOT typed by hand (Batch 130). */
        SOURCE;

        /** {@code manuelle} or {@code source}, the values of the public query parameter. */
        public static AttributeOrigin parse(String origin) {
            return switch (origin) {
                case "manuelle" -> MANUAL;
                case "source" -> SOURCE;
                default -> throw new IllegalArgumentException(
                        "origine inconnue : " + origin + " (manuelle ou source)");
            };
        }
    }

    /**
     * @param volumesUpTo the volumes from 1 to this one, instead of one volume; {@code null} for a single copy
     * @param byHand      no source knows this work: a new page made from it waits for a check
     */
    public record QuickAdd(UUID entityTypeId, String title, OwnershipCondition condition,
                           Map<String, Object> attributes, Integer volumeNumber, String edition,
                           String volumeImageUrl, LocalDate acquiredAt, String platform, boolean byHand,
                           Integer volumesUpTo) {
        public QuickAdd(UUID entityTypeId, String title, OwnershipCondition condition, Map<String, Object> attributes,
                        Integer volumeNumber, String edition, String volumeImageUrl, LocalDate acquiredAt, String platform,
                        boolean byHand) {
            this(entityTypeId, title, condition, attributes, volumeNumber, edition, volumeImageUrl, acquiredAt, platform, byHand, null);
        }
    }

    /**
     * Path 1: creates the work and its first copy, or attaches a copy to the
     * existing work with the same title. The attributes are completed with what
     * the sources know before the add.
     */
    public QuickAddResult quickAdd(QuickAdd command) {
        entityTypeLookup.require(command.entityTypeId());
        Map<String, Object> given = command.attributes() == null ? Map.of() : command.attributes();
        if (command.byHand()) {
            WorkReviewService.requireReadable(given);
        }
        Map<String, Object> attributes = metadataDetailsService.complete(command.entityTypeId(), given);
        if (!command.byHand()) {
            return add(command, attributes);
        }
        // Together: a page whose mark failed would look confirmed, and the next try would find it there.
        return transaction.execute(status -> {
            QuickAddResult result = add(command, attributes);
            if (!result.matchedExistingEntity()) {
                workReviews.submit(result.entityId(), given);
            }
            return result;
        });
    }

    private QuickAddResult add(QuickAdd command, Map<String, Object> attributes) {
        if (command.volumesUpTo() != null) {
            return quickAddService.addVolumesUpTo(command.volumesUpTo(), command.entityTypeId(), command.title(),
                    command.condition(), attributes, command.edition());
        }
        return quickAddService.addNewEntityWithOwnership(
                command.entityTypeId(), command.title(), command.condition(), attributes,
                command.volumeNumber(), command.edition(), command.volumeImageUrl(), null,
                command.acquiredAt(), command.platform());
    }

    public Entity get(UUID id) {
        return entityRepository.findById(id).orElseThrow(() -> new NotFoundException("Œuvre introuvable."));
    }

    public List<Entity> listByType(UUID entityTypeId) {
        return entityRepository.findAllByType(entityTypeId);
    }

    /**
     * Completes or fixes the attributes. The rule "a key typed by hand is never
     * overwritten by a source" is held here, not on the screen, so that it holds
     * from any action.
     */
    @Transactional
    public Entity mergeAttributes(UUID entityId, Map<String, Object> attributes, AttributeOrigin origin) {
        requireValues(attributes);
        if (attributes.containsKey(WorkRemarks.EXPORT_KEY)) {
            // An app opened before the remarks became private: here, every account would read them.
            throw new IllegalArgumentException("Recharge la page pour enregistrer ta remarque : elle est maintenant privée.");
        }
        Entity entity = get(entityId);
        if (origin == AttributeOrigin.SOURCE) {
            requireFreeIds(entity, attributes);
            entity.recopierDepuisLaSource(attributes);
        } else {
            entity.saisirAttributs(attributes);
        }
        return entityRepository.save(entity);
    }

    /** A work that gets its first id at a source is recognized: it waits for no check. Two works never share one. */
    private void requireFreeIds(Entity entity, Map<String, Object> attributes) {
        Map<String, String> known = SourceIds.of(entity.attributes());
        boolean linked = false;
        for (Map.Entry<String, String> id : SourceIds.of(attributes).entrySet()) {
            if (known.containsKey(id.getKey())) {
                continue;
            }
            if (entityRepository.findBySourceId(entity.entityTypeId(), id.getKey(), id.getValue()).isPresent()) {
                throw new IllegalStateException("Cette œuvre est déjà au catalogue.");
            }
            linked = true;
        }
        if (linked && known.isEmpty() && workReviews != null) {
            workReviews.confirm(entity.id());
        }
    }

    /** Removing an attribute has its own call: an empty value would end as a 500 further down. */
    private static void requireValues(Map<String, Object> attributes) {
        if (attributes.values().stream().anyMatch(Objects::isNull)) {
            throw new IllegalArgumentException("Une information ne peut pas être vide : retire-la plutôt.");
        }
    }

    /** No error when the key did not exist. */
    @Transactional
    public void removeAttribute(UUID entityId, String key) {
        Entity entity = entityRepository.findById(entityId)
                .orElseThrow(() -> new NotFoundException("Œuvre introuvable."));
        entity.removeAttribute(key);
        entityRepository.save(entity);
    }

    /**
     * The domain refuses an empty title (400), and a title another work of the category already has is a
     * conflict (409), unless a source tells the two apart. Its editions take the new title: left on the old one, a new work of that name would get them.
     */
    @Transactional
    public Entity rename(UUID entityId, String title) {
        Entity entity = get(entityId);
        String trimmed = title == null ? "" : title.trim();
        if (!trimmed.equalsIgnoreCase(entity.title())
                && entityRepository.findAllByTypeAndTitle(entity.entityTypeId(), trimmed).stream()
                        .anyMatch(other -> !other.id().equals(entityId)
                                && !SourceIds.different(other.attributes(), entity.attributes()))) {
            throw new IllegalStateException("Une œuvre de cette catégorie porte déjà ce titre.");
        }
        entity.rename(trimmed);
        Entity renamed = entityRepository.save(entity);
        editionLinkers.forEach(linker -> linker.workRenamed(renamed));
        return renamed;
    }

    /**
     * Completes or fixes the attributes of a volume, with the same rule as the work: a key typed
     * by hand is never overwritten by a source. A cover that a check finds unusable is left out.
     * <p>
     * Not transactional: a cover check can be an HTTP probe (BnF), and it must
     * not hold a database connection. There is a single save.
     */
    public Entity mergeVariantAttributes(UUID entityId, UUID variantId, Map<String, Object> attributes, AttributeOrigin origin) {
        requireValues(attributes);
        Map<String, Object> kept = attributes;
        if (attributes.get(COVER_IMAGE_URL) instanceof String url
                && coverChecks.stream().anyMatch(check -> !check.estUtilisable(url))) {
            kept = new HashMap<>(attributes);
            kept.remove(COVER_IMAGE_URL);
        }
        // Read after the probe: a copy from before it would undo what changed meanwhile.
        Entity entity = get(entityId);
        if (entity.variants().stream().noneMatch(v -> v.id().equals(variantId))) {
            throw new NotFoundException("Élément introuvable.");
        }
        if (origin == AttributeOrigin.SOURCE) {
            entity.copyVariantFromSource(variantId, kept);
        } else {
            entity.typeVariantAttributes(variantId, kept);
        }
        return entityRepository.save(entity);
    }
}
