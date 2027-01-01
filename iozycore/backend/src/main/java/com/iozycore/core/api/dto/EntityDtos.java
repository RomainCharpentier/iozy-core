package com.iozycore.core.api.dto;

import com.iozycore.core.domain.catalog.Entity;
import com.iozycore.core.domain.catalog.Variant;
import com.iozycore.core.domain.ownership.OwnershipCondition;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

public final class EntityDtos {

    private EntityDtos() {
    }

    /** Request body of the quick add (UC1 / path 1). attributes is
     * optional - typically filled with the attributes of a MetadataCandidate
     * chosen after a search through GET /api/metadata/search. volumeNumber,
     * edition and volumeImageUrl are optional and all reserved for the "volume
     * of a series" case (Manga): see QuickAddService for the series
     * (Entity) / specific volume of an edition (Variant) distinction. volumeImageUrl is the
     * cover of THIS specific volume (see VolumeCandidate), different from the
     * cover of the series possibly present in attributes.
     * No price: a user never types one, the copy gets the new price the
     * providers know (see PaidPriceFromProviders).
     * volumesUpTo: the volumes from 1 to this one in one call, those already owned left out. */
    public record QuickAddRequest(UUID entityTypeId, String title, OwnershipCondition condition,
                                   Map<String, Object> attributes, Integer volumeNumber, String edition,
                                   String volumeImageUrl, LocalDate acquiredAt,
                                   String platform, boolean byHand, Integer volumesUpTo) {
        public Map<String, Object> attributesOrEmpty() {
            return attributes == null ? Map.of() : attributes;
        }
    }

    public record VariantResponse(UUID id, String label, Map<String, Object> attributes, UUID mangaEditionId,
                                  Set<String> champsSaisis) {
        public static VariantResponse from(Variant variant) {
            return new VariantResponse(variant.id(), variant.label(), variant.attributes(), variant.mangaEditionId(),
                    variant.typedKeys());
        }
    }

    /** champsSaisis: the attribute keys typed by hand, which a reload
     *  from the source does not touch (Batch 130) - the screen flags them. */
    public record EntityResponse(UUID id, UUID entityTypeId, String title, Map<String, Object> attributes,
                                  Set<UUID> tagIds, List<VariantResponse> variants, Set<String> champsSaisis) {
        public static EntityResponse from(Entity entity) {
            return new EntityResponse(
                    entity.id(), entity.entityTypeId(), entity.title(), entity.attributes(), entity.tagIds(),
                    entity.variants().stream().map(VariantResponse::from).toList(), entity.champsSaisis());
        }
    }

    /** Response of the quick add - matchedExistingEntity says that a duplicate
     * was avoided by reusing an existing Entity (UC1, step 6). variantId
     * is null if no volume was specified; matchedExistingVariant says
     * that an active Ownership already references this same volume (useful to warn
     * the user that they may already own this edition of this volume).
     * ownershipId and wishRemoved are what an undo needs, as in AcquiredDto. */
    public record QuickAddResponse(UUID entityId, boolean matchedExistingEntity,
                                    UUID variantId, boolean matchedExistingVariant,
                                    UUID ownershipId, boolean wishRemoved, int added) {
    }
}
