package com.iozycore.core.infrastructure.persistence.tierlist;

import com.iozycore.core.domain.tierlist.EntityRank;
import com.iozycore.core.domain.tierlist.EntityRankRepository;
import com.iozycore.core.domain.tierlist.Rank;
import lombok.RequiredArgsConstructor;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

interface EntityRankJpaRepository extends JpaRepository<EntityRankJpaEntity, UUID> {

    /**
     * The rank the CURRENT account gave to this work, through a query.
     *
     * <p>A derived query is filtered by owner (see ProprietaireCourant); a
     * load by primary key is not. Every read and every write of this adapter
     * starts here, so that a rank is always looked up as "this work, for me".
     */
    Optional<EntityRankJpaEntity> findOneByEntityId(UUID entityId);
    List<EntityRankJpaEntity> findByEntityIdIn(Set<UUID> entityIds);
}

@Repository
@Transactional
@RequiredArgsConstructor
class JpaEntityRankRepositoryAdapter implements EntityRankRepository {

    private final EntityRankJpaRepository jpaRepository;

    @Override
    public EntityRank save(EntityRank entityRank) {
        // Find MY row for this work first, then change it or create it.
        // Saving a new object with the work as its key (as before V50) merged
        // by primary key, without the owner filter: the second account to rank
        // a work silently changed the rank of the first one.
        String rank = entityRank.rank().name();
        EntityRankJpaEntity row = jpaRepository.findOneByEntityId(entityRank.entityId())
                .map(existing -> {
                    existing.rerank(rank, entityRank.rankedAt());
                    return existing;
                })
                // The owner is left empty: Hibernate fills it on insert.
                .orElseGet(() -> new EntityRankJpaEntity(
                        UUID.randomUUID(), entityRank.entityId(), null, rank, entityRank.rankedAt()));
        return toDomain(jpaRepository.save(row));
    }

    @Override
    public Optional<EntityRank> findByEntityId(UUID entityId) {
        return jpaRepository.findOneByEntityId(entityId).map(JpaEntityRankRepositoryAdapter::toDomain);
    }

    @Override
    public List<EntityRank> findByEntityIds(Set<UUID> entityIds) {
        if (entityIds.isEmpty()) return List.of();
        return jpaRepository.findByEntityIdIn(entityIds).stream()
                .map(JpaEntityRankRepositoryAdapter::toDomain)
                .collect(Collectors.toList());
    }

    @Override
    public void deleteByEntityId(UUID entityId) {
        // Go through a filtered READ, never through deleteById: it
        // loads by primary key without a query, so without the owner
        // isolation - it deleted the row of another account, with no error and
        // no trace (found by the isolation test). Nothing to delete is
        // also the normal case: the port contract is idempotent.
        jpaRepository.findOneByEntityId(entityId).ifPresent(jpaRepository::delete);
    }

    private static EntityRank toDomain(EntityRankJpaEntity jpa) {
        return EntityRank.reconstitute(jpa.getEntityId(), jpa.getOwnerId(), Rank.valueOf(jpa.getRank()), jpa.getRankedAt());
    }
}
