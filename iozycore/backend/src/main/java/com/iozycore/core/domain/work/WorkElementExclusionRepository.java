package com.iozycore.core.domain.work;

import java.util.List;
import java.util.UUID;

/** The excluded elements of the current account - separated by owner, like the wishes. */
public interface WorkElementExclusionRepository {

    /** Idempotent: excluding an element twice keeps one row. */
    void save(WorkElementExclusion exclusion);

    /** Idempotent: removing what is not there does nothing. */
    void delete(UUID entityId, String elementKey);

    List<WorkElementExclusion> findByEntityId(UUID entityId);

    List<WorkElementExclusion> findAll();
}
