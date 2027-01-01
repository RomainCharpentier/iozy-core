package com.iozycore.core.infrastructure.persistence.catalog;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface EntityJpaRepository extends JpaRepository<EntityJpaEntity, UUID> {
    /**
     * Case and accents do not make another work: "pokemon" is "Pokémon". Only
     * the Latin accents are folded (U+0300 to U+036F), so a Japanese voicing
     * mark or a sign ("C++", "C#") still does.
     * <p>
     * The exact spelling comes first, then always the same one: a catalog can
     * hold duplicates made before this rule.
     */
    @Query(nativeQuery = true, value = """
            SELECT * FROM entity
            WHERE entity_type_id = :entityTypeId
              AND lower(regexp_replace(normalize(title, NFD), '[\\u0300-\\u036f]', '', 'g'))
                = lower(regexp_replace(normalize(CAST(:title AS text), NFD), '[\\u0300-\\u036f]', '', 'g'))
            ORDER BY (lower(title) = lower(CAST(:title AS text))) DESC, id
            """)
    List<EntityJpaEntity> findByTitle(@Param("entityTypeId") UUID entityTypeId, @Param("title") String title);

    @Query(nativeQuery = true, value = """
            SELECT * FROM entity WHERE entity_type_id = :entityTypeId AND attributes ->> :key = :id ORDER BY id LIMIT 1
            """)
    Optional<EntityJpaEntity> findBySourceId(@Param("entityTypeId") UUID entityTypeId, @Param("key") String key,
                                             @Param("id") String id);

    List<EntityJpaEntity> findByEntityTypeId(UUID entityTypeId);
    boolean existsByEntityTypeId(UUID entityTypeId);

    /**
     * The scope of a cross-type search (UC4): type and tag, each
     * optional (null to ignore this filter). The TITLE is no longer filtered
     * here - a LIKE on LOWER(title) did not fold accents or
     * punctuation, and "pokemon" did not find "Pokémon". It is filtered
     * in memory in the adapter (see JpaEntityRepositoryAdapter.search),
     * with the same rule as everywhere else (TexteRecherche).
     */
    @Query("SELECT e FROM EntityJpaEntity e WHERE "
            + "(:entityTypeId IS NULL OR e.entityTypeId = :entityTypeId) "
            + "AND (:tagId IS NULL OR :tagId MEMBER OF e.tagIds) "
            + "ORDER BY e.title")
    List<EntityJpaEntity> findByFiltres(@Param("entityTypeId") UUID entityTypeId,
                                        @Param("tagId") UUID tagId);
}
