package com.iozycore.core.infrastructure.persistence.catalog;

import jakarta.persistence.*;
import lombok.Getter;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@Entity
@Table(name = "variant")
@Getter
public class VariantJpaEntity {

    @Id
    private UUID id;

    @Column(name = "entity_id", nullable = false)
    private UUID entityId;

    @Column(nullable = false)
    private String label;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private Map<String, Object> attributes;

    @Column(name = "manga_edition_id")
    private UUID mangaEditionId;

    /** The attribute keys typed by hand (V73). */
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "manual_attribute_keys", columnDefinition = "jsonb", nullable = false)
    private List<String> manualAttributeKeys = new ArrayList<>();

    protected VariantJpaEntity() {
        // required by JPA
    }

    public VariantJpaEntity(UUID id, UUID entityId, String label, Map<String, Object> attributes, UUID mangaEditionId,
                            Set<String> typedKeys) {
        this.id = id;
        this.entityId = entityId;
        this.label = label;
        this.attributes = attributes;
        this.mangaEditionId = mangaEditionId;
        this.manualAttributeKeys = new ArrayList<>(typedKeys);
    }
}
