package com.iozycore.core.export;

import com.iozycore.core.application.auth.UtilisateurCourant;
import com.iozycore.core.domain.follow.FollowedWork;
import com.iozycore.core.domain.follow.FollowedWorkRepository;

import com.iozycore.core.domain.catalog.Entity;
import com.iozycore.core.domain.share.AccountAvatar;
import com.iozycore.core.domain.share.FavoriteWorks;
import com.iozycore.core.domain.share.ProfileVisibility;
import com.iozycore.core.domain.catalog.EntityRepository;
import com.iozycore.core.domain.catalog.EntityType;
import com.iozycore.core.domain.catalog.EntityTypeRepository;
import com.iozycore.core.domain.catalog.Relationship;
import com.iozycore.core.domain.catalog.RelationshipRepository;
import com.iozycore.core.domain.catalog.Tag;
import com.iozycore.core.domain.catalog.TagRepository;
import com.iozycore.core.domain.catalog.Variant;
import com.iozycore.core.domain.experience.Experience;
import com.iozycore.core.domain.experience.ExperienceRepository;
import com.iozycore.core.domain.ownership.Ownership;
import com.iozycore.core.domain.ownership.OwnershipRepository;
import com.iozycore.core.domain.tierlist.EntityRank;
import com.iozycore.core.domain.tierlist.EntityRankRepository;
import com.iozycore.core.domain.tierlist.TierList;
import com.iozycore.core.domain.tierlist.TierListItem;
import com.iozycore.core.domain.tierlist.TierListItemRepository;
import com.iozycore.core.domain.tierlist.TierListRepository;
import com.iozycore.core.domain.user.AccountPreferencesRepository;
import com.iozycore.core.domain.wishlist.WishlistEntry;
import com.iozycore.core.domain.wishlist.WishlistEntryRepository;
import com.iozycore.core.domain.work.WorkCollectorStatus;
import com.iozycore.core.domain.work.WorkCollectorStatusRepository;
import com.iozycore.core.domain.work.WorkElementExclusion;
import com.iozycore.core.domain.work.WorkElementExclusionRepository;
import com.iozycore.core.domain.work.WorkRemarks;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * "Full data export (JSON/CSV)" (§19, docs/CONCEPTION.md) -
 * pure cross-context read, never modifies Catalog/Ownership/
 * Experience/Wishlist (same pattern as StatsService). See ExportDocument
 * for the denormalization principle that makes the export self-sufficient.
 */
@Service
@RequiredArgsConstructor
public class ExportService {

    private final EntityRepository entityRepository;
    private final EntityTypeRepository entityTypeRepository;
    private final OwnershipRepository ownershipRepository;
    private final ExperienceRepository experienceRepository;
    private final WishlistEntryRepository wishlistEntryRepository;
    private final FollowedWorkRepository followedWorkRepository;
    private final RelationshipRepository relationshipRepository;
    private final TagRepository tagRepository;
    private final EntityRankRepository entityRankRepository;
    private final TierListRepository tierListRepository;
    private final TierListItemRepository tierListItemRepository;
    /** What each universe adds to the document - manga, its editions and its prices (Batch 133). */
    private final FavoriteWorks favoriteWorks;
    private final ProfileVisibility profileVisibility;
    private final WorkCollectorStatusRepository collectorStatusRepository;
    private final WorkElementExclusionRepository elementExclusionRepository;
    private final AccountPreferencesRepository accountPreferencesRepository;
    private final AccountAvatar accountAvatar;
    private final WorkRemarks workRemarks;
    private final UtilisateurCourant utilisateurCourant;
    private final List<TransferModule> modules;

    public ExportDocument buildExportDocument() {
        Map<UUID, EntityType> typesById = entityTypeRepository.findAll().stream()
                .collect(Collectors.toMap(EntityType::id, t -> t));
        Map<UUID, Tag> tagsById = tagRepository.findAll().stream()
                .collect(Collectors.toMap(Tag::id, t -> t));

        List<Entity> allEntities = new ArrayList<>();
        for (EntityType type : typesById.values()) {
            allEntities.addAll(entityRepository.findAllByType(type.id()));
        }
        Map<UUID, Entity> entitiesById = allEntities.stream().collect(Collectors.toMap(Entity::id, e -> e));
        Map<UUID, String> variantLabelsById = allEntities.stream()
                .flatMap(e -> e.variants().stream())
                .collect(Collectors.toMap(Variant::id, Variant::label));

        List<Ownership> ownerships = ownershipRepository.findAll();
        List<Experience> experiences = experienceRepository.findAll();
        List<WishlistEntry> wishes = wishlistEntryRepository.findAll();
        List<FollowedWork> followedWorks = followedWorkRepository.findAll();
        List<EntityRank> ranks = entityRankRepository.findByEntityIds(entitiesById.keySet());
        List<UUID> favorites = favoriteWorks.of(utilisateurCourant.proprietaire());
        List<WorkCollectorStatus> statuses = collectorStatusRepository.findAll();
        List<WorkElementExclusion> exclusions = elementExclusionRepository.findAll();
        Map<UUID, String> remarks = workRemarks.of(utilisateurCourant.proprietaire());
        List<TierList> allTierLists = new ArrayList<>(tierListRepository.findAllUniversesLists());
        for (EntityType type : typesById.values()) {
            allTierLists.addAll(tierListRepository.findByEntityTypeId(type.id()));
        }
        Map<UUID, List<TierListItem>> itemsByList = allTierLists.stream()
                .collect(Collectors.toMap(TierList::id, l -> tierListItemRepository.findByTierListId(l.id())));

        // The catalog is shared: only the works this account touches leave with it.
        Set<UUID> touched = new HashSet<>(favorites);
        touched.addAll(remarks.keySet());
        ownerships.forEach(o -> touched.add(o.entityId()));
        experiences.forEach(x -> touched.add(x.entityId()));
        wishes.forEach(w -> touched.add(w.entityId()));
        followedWorks.forEach(f -> touched.add(f.entityId()));
        ranks.forEach(r -> touched.add(r.entityId()));
        statuses.forEach(s -> touched.add(s.entityId()));
        exclusions.forEach(x -> touched.add(x.entityId()));
        itemsByList.values().forEach(items -> items.forEach(i -> touched.add(i.entityId())));
        modules.forEach(module -> touched.addAll(module.touchedWorks(entitiesById.keySet())));
        Map<UUID, Entity> touchedWorks = allEntities.stream().filter(e -> touched.contains(e.id()))
                .collect(Collectors.toMap(Entity::id, e -> e));

        List<ExportDocument.EntityExport> entityExports = touchedWorks.values().stream()
                .map(entity -> toEntityExport(entity, typesById, tagsById, remarks.get(entity.id())))
                .toList();

        List<ExportDocument.OwnershipExport> ownershipExports = ownerships.stream()
                .map(ownership -> toOwnershipExport(ownership, entitiesById, variantLabelsById))
                .toList();

        List<ExportDocument.ExperienceExport> experienceExports = experiences.stream()
                .map(experience -> toExperienceExport(experience, entitiesById, variantLabelsById))
                .toList();

        List<ExportDocument.WishlistEntryExport> wishlistExports = wishes.stream()
                .map(entry -> toWishlistExport(entry, entitiesById, variantLabelsById))
                .toList();

        List<ExportDocument.FollowedWorkExport> followedWorkExports = followedWorks.stream()
                .map(work -> toFollowedWorkExport(work, entitiesById))
                .toList();

        List<ExportDocument.RelationshipExport> relationshipExports = relationshipRepository.findAll().stream()
                .filter(r -> touched.contains(r.sourceEntityId()) && touched.contains(r.targetEntityId()))
                .map(relationship -> toRelationshipExport(relationship, entitiesById))
                .toList();

        List<ExportDocument.TagExport> tagExports = tagsById.values().stream()
                .filter(tag -> touchedWorks.values().stream().anyMatch(e -> e.tagIds().contains(tag.id())))
                .map(tag -> new ExportDocument.TagExport(tag.id(), tag.label()))
                .toList();

        List<ExportDocument.GeneralRankExport> generalRankExports = ranks.stream()
                .map(rank -> new ExportDocument.GeneralRankExport(rank.entityId(),
                        titleOf(rank.entityId(), entitiesById), rank.rank().name()))
                .toList();

        List<ExportDocument.TierListExport> tierListExports = allTierLists.stream()
                .map(list -> new ExportDocument.TierListExport(list.id(), list.name(),
                        list.entityTypeId().map(id -> labelOf(id, typesById)).orElse(null),
                        list.description().orElse(null),
                        list.activeRanks().stream().map(Enum::name).toList(),
                        itemsByList.get(list.id()).stream()
                                .map(item -> new ExportDocument.TierListItemExport(item.entityId(),
                                        titleOf(item.entityId(), entitiesById),
                                        item.rank().map(Enum::name).orElse(null)))
                                .toList()))
                .toList();

        List<ExportDocument.EntityTypeExport> typeExports = typesById.values().stream()
                .filter(t -> touchedWorks.values().stream().anyMatch(e -> e.entityTypeId().equals(t.id()))
                        || allTierLists.stream().anyMatch(l -> l.entityTypeId().filter(t.id()::equals).isPresent()))
                .map(t -> new ExportDocument.EntityTypeExport(t.id(), t.code(), t.label(),
                        List.copyOf(t.allowedExperienceTypes()), List.copyOf(t.customFieldKeys()),
                        t.colorKey(), t.iconKey(), t.aspectKey()))
                .toList();

        // The sections of the universes - the core assembles them without reading them (Batch 133).
        ExportDocument.SectionsUnivers univers = ExportDocument.SectionsUnivers.vides();
        for (TransferModule module : modules) {
            univers = univers.avec(module.exporter(touchedWorks));
        }

        return new ExportDocument(Instant.now().toString(), entityExports, ownershipExports, experienceExports,
                wishlistExports, relationshipExports, tagExports, univers.editions(), generalRankExports,
                tierListExports, univers.marketObservations(), univers.followedEditions(), followedWorkExports, typeExports,
                univers.collectorPreferences(),
                favorites.stream()
                        .map(id -> new ExportDocument.FavoriteExport(id, titleOf(id, entitiesById)))
                        .toList(),
                profileVisibility.isPublic(utilisateurCourant.proprietaire()),
                statuses.stream()
                        .map(s -> new ExportDocument.CollectorStatusExport(s.entityId(),
                                titleOf(s.entityId(), entitiesById), s.status().name(), s.updatedAt()))
                        .toList(),
                exclusions.stream()
                        .map(x -> new ExportDocument.ExcludedElementExport(x.entityId(),
                                titleOf(x.entityId(), entitiesById), x.elementKey(), x.label()))
                        .toList(),
                accountPreferencesRepository.find(),
                accountAvatar.find(utilisateurCourant.proprietaire()).map(AccountAvatar.Avatar::jpeg).orElse(null));
    }

    private static ExportDocument.EntityExport toEntityExport(Entity entity, Map<UUID, EntityType> typesById,
                                                                Map<UUID, Tag> tagsById, String remark) {
        // The remark travels where it always did: older files and today's read the same way.
        Map<String, Object> attributes = new HashMap<>(entity.attributes());
        if (remark != null) {
            attributes.put(WorkRemarks.EXPORT_KEY, remark);
        }
        EntityType type = typesById.get(entity.entityTypeId());
        List<String> tagLabels = entity.tagIds().stream()
                .map(tagsById::get)
                .filter(java.util.Objects::nonNull)
                .map(Tag::label)
                .toList();
        List<ExportDocument.VariantExport> variants = entity.variants().stream()
                .map(v -> new ExportDocument.VariantExport(v.id(), v.label(), v.attributes(), v.mangaEditionId(),
                        List.copyOf(v.typedKeys())))
                .toList();
        return new ExportDocument.EntityExport(entity.id(), type != null ? type.code() : null,
                type != null ? type.label() : null, entity.title(), attributes, tagLabels, variants,
                entity.champsSaisis().stream().sorted().toList());
    }

    private static ExportDocument.OwnershipExport toOwnershipExport(Ownership ownership, Map<UUID, Entity> entitiesById,
                                                                      Map<UUID, String> variantLabelsById) {
        Entity entity = entitiesById.get(ownership.entityId());
        UUID variantId = ownership.variantId().orElse(null);
        return new ExportDocument.OwnershipExport(ownership.id(), ownership.entityId(),
                entity != null ? entity.title() : null, variantId,
                variantId != null ? variantLabelsById.get(variantId) : null,
                ownership.condition().name(), ownership.status().name(), ownership.acquiredAt(), ownership.note(),
                ownership.purchasePrice().orElse(null), ownership.platform().orElse(null),
                ownership.createdAt());
    }

    private static ExportDocument.ExperienceExport toExperienceExport(Experience experience, Map<UUID, Entity> entitiesById,
                                                                        Map<UUID, String> variantLabelsById) {
        Entity entity = entitiesById.get(experience.entityId());
        UUID variantId = experience.variantId().orElse(null);
        return new ExportDocument.ExperienceExport(experience.id(), experience.entityId(),
                entity != null ? entity.title() : null, variantId,
                variantId != null ? variantLabelsById.get(variantId) : null,
                experience.experienceType(), experience.occurredAt(), experience.rating().orElse(null),
                experience.comment());
    }

    private static ExportDocument.WishlistEntryExport toWishlistExport(WishlistEntry entry, Map<UUID, Entity> entitiesById,
                                                                        Map<UUID, String> variantLabelsById) {
        Entity entity = entitiesById.get(entry.entityId());
        UUID variantId = entry.variantId().orElse(null);
        return new ExportDocument.WishlistEntryExport(entry.id(), entry.entityId(),
                entity != null ? entity.title() : null, variantId,
                variantId != null ? variantLabelsById.get(variantId) : null, entry.addedAt());
    }

    private static ExportDocument.FollowedWorkExport toFollowedWorkExport(FollowedWork work, Map<UUID, Entity> entitiesById) {
        Entity entity = entitiesById.get(work.entityId());
        return new ExportDocument.FollowedWorkExport(work.entityId(), entity != null ? entity.title() : null, work.followedAt());
    }

    private static ExportDocument.RelationshipExport toRelationshipExport(Relationship relationship, Map<UUID, Entity> entitiesById) {
        Entity source = entitiesById.get(relationship.sourceEntityId());
        Entity target = entitiesById.get(relationship.targetEntityId());
        return new ExportDocument.RelationshipExport(relationship.id(), relationship.sourceEntityId(),
                source != null ? source.title() : null, relationship.targetEntityId(),
                target != null ? target.title() : null, relationship.relationshipType());
    }

    private static String titleOf(UUID entityId, Map<UUID, Entity> entitiesById) {
        Entity entity = entitiesById.get(entityId);
        return entity == null ? null : entity.title();
    }

    private static String labelOf(UUID entityTypeId, Map<UUID, EntityType> typesById) {
        EntityType type = typesById.get(entityTypeId);
        return type == null ? null : type.label();
    }
}
