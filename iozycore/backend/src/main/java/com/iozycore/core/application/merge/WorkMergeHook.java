package com.iozycore.core.application.merge;

import java.util.Map;
import java.util.UUID;

/** Extension point: what a universe keeps about a work, and must move when two works become one. */
public interface WorkMergeHook {

    /** Called once the rows of the core are on the kept work, before the absorbed one is deleted. */
    void afterMove(UUID keptId, UUID absorbedId, Map<UUID, UUID> sameVolumes);
}
