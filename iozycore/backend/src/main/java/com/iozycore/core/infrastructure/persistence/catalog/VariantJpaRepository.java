package com.iozycore.core.infrastructure.persistence.catalog;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.UUID;

public interface VariantJpaRepository extends JpaRepository<VariantJpaEntity, UUID> {
    List<VariantJpaEntity> findByEntityId(UUID entityId);

    /** Grouped loading: without it, listing N works cost N queries for volumes
     * (one per work), on the busiest path of the app - see
     * JpaEntityRepositoryAdapter.withVariants. */
    List<VariantJpaEntity> findByEntityIdIn(Collection<UUID> entityIds);

    /** The volumes and the works that carry this code; two rows are enough to know it names nothing for sure. */
    @Query(nativeQuery = true, value = """
            SELECT CAST(entity_id AS text), CAST(id AS text) FROM variant WHERE attributes ->> 'barcode' = :code
            UNION ALL
            SELECT CAST(id AS text), NULL FROM entity WHERE attributes ->> 'barcode' = :code
            LIMIT 2
            """)
    List<String[]> findCoded(@Param("code") String code);

    long countByMangaEditionId(UUID mangaEditionId);
}
