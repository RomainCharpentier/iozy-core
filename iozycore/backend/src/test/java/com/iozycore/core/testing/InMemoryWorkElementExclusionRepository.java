package com.iozycore.core.testing;

import com.iozycore.core.domain.work.WorkElementExclusion;
import com.iozycore.core.domain.work.WorkElementExclusionRepository;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

/** Shared in-memory double of {@link WorkElementExclusionRepository}, for application tests without Spring. */
public class InMemoryWorkElementExclusionRepository implements WorkElementExclusionRepository {

    private final List<WorkElementExclusion> rows = new ArrayList<>();

    @Override
    public void save(WorkElementExclusion exclusion) {
        delete(exclusion.entityId(), exclusion.elementKey());
        rows.add(exclusion);
    }

    @Override
    public void delete(UUID entityId, String elementKey) {
        rows.removeIf(row -> row.entityId().equals(entityId) && row.elementKey().equals(elementKey));
    }

    @Override
    public List<WorkElementExclusion> findByEntityId(UUID entityId) {
        return rows.stream().filter(row -> row.entityId().equals(entityId)).toList();
    }

    @Override
    public List<WorkElementExclusion> findAll() {
        return List.copyOf(rows);
    }
}
