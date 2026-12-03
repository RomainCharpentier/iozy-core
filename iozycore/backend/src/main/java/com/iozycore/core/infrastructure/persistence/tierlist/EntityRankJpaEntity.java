package com.iozycore.core.infrastructure.persistence.tierlist;

import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.TenantId;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "entity_rank")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Getter
public class EntityRankJpaEntity {

    // The row has its own id since V50. The work alone was the key before:
    // one rank per work for the whole installation, so the second account to
    // rank a work wrote over the rank of the first one. The rule is now one
    // rank per work AND per account (unique index entity_rank_one_per_work).
    @Id
    private UUID id;

    @Column(name = "entity_id", nullable = false)
    private UUID entityId;

    // Isolation by owner: Hibernate adds this column to the

    // WHERE clause of every query on this entity, and fills it on

    // insert from ProprietaireCourant. A filter you cannot

    // forget, instead of a condition to rewrite in every query.

    @TenantId

    @Column(name = "owner_id", nullable = false)
    private UUID ownerId;

    @Column(nullable = false, length = 1)
    private String rank;

    @Column(name = "ranked_at", nullable = false)
    private Instant rankedAt;

    public EntityRankJpaEntity(UUID id, UUID entityId, UUID ownerId, String rank, Instant rankedAt) {
        this.id = id;
        this.entityId = entityId;
        this.ownerId = ownerId;
        this.rank = rank;
        this.rankedAt = rankedAt;
    }

    /** Changes the rank of a row that already exists; the work and the owner never change. */
    void rerank(String rank, Instant rankedAt) {
        this.rank = rank;
        this.rankedAt = rankedAt;
    }
}
