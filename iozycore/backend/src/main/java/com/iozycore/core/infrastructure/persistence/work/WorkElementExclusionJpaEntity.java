package com.iozycore.core.infrastructure.persistence.work;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.TenantId;

import java.util.UUID;

@Entity
@Table(name = "work_element_exclusion")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Getter
public class WorkElementExclusionJpaEntity {

    @Id
    private UUID id;

    @Column(name = "entity_id", nullable = false)
    private UUID entityId;

    // Isolation by owner, like a wish: Hibernate adds this column to every query.
    @TenantId
    @Column(name = "owner_id", nullable = false)
    private UUID ownerId;

    @Column(name = "element_key", nullable = false)
    private String elementKey;

    @Column(nullable = false)
    private String label;
}
