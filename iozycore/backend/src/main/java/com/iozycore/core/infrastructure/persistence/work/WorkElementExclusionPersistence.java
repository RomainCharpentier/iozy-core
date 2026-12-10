package com.iozycore.core.infrastructure.persistence.work;

import com.iozycore.core.domain.work.WorkElementExclusion;
import com.iozycore.core.domain.work.WorkElementExclusionRepository;
import com.iozycore.core.infrastructure.multitenance.ProprietaireCourant;
import lombok.RequiredArgsConstructor;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

interface WorkElementExclusionJpaRepository extends JpaRepository<WorkElementExclusionJpaEntity, UUID> {
    // Derived queries, so filtered by owner.
    List<WorkElementExclusionJpaEntity> findByEntityId(UUID entityId);

    List<WorkElementExclusionJpaEntity> findByEntityIdAndElementKey(UUID entityId, String elementKey);

    /** Insert once: a second exclusion of the same element is no error. Native SQL, so the owner is passed by hand. */
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query(value = """
            INSERT INTO work_element_exclusion (id, entity_id, owner_id, element_key, label)
            VALUES (:id, :entityId, :ownerId, :elementKey, :label)
            ON CONFLICT (entity_id, owner_id, element_key) DO NOTHING
            """, nativeQuery = true)
    void insertOnce(@Param("id") UUID id, @Param("entityId") UUID entityId, @Param("ownerId") UUID ownerId,
                    @Param("elementKey") String elementKey, @Param("label") String label);
}

@Repository
@Transactional
@RequiredArgsConstructor
class JpaWorkElementExclusionRepositoryAdapter implements WorkElementExclusionRepository {

    private final WorkElementExclusionJpaRepository jpaRepository;
    private final ProprietaireCourant owner;

    @Override
    public void save(WorkElementExclusion exclusion) {
        jpaRepository.insertOnce(UUID.randomUUID(), exclusion.entityId(), owner.resolveCurrentTenantIdentifier(),
                exclusion.elementKey(), exclusion.label());
    }

    /** Read first (filtered by owner), then delete what was found: deleteBy... ignores the owner. */
    @Override
    public void delete(UUID entityId, String elementKey) {
        jpaRepository.deleteAll(jpaRepository.findByEntityIdAndElementKey(entityId, elementKey));
    }

    @Override
    public List<WorkElementExclusion> findByEntityId(UUID entityId) {
        return jpaRepository.findByEntityId(entityId).stream().map(JpaWorkElementExclusionRepositoryAdapter::toDomain).toList();
    }

    @Override
    public List<WorkElementExclusion> findAll() {
        return jpaRepository.findAll().stream().map(JpaWorkElementExclusionRepositoryAdapter::toDomain).toList();
    }

    private static WorkElementExclusion toDomain(WorkElementExclusionJpaEntity jpa) {
        return new WorkElementExclusion(jpa.getEntityId(), jpa.getElementKey(), jpa.getLabel());
    }
}
