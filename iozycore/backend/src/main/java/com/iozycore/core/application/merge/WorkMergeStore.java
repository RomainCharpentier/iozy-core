package com.iozycore.core.application.merge;

import java.util.Map;
import java.util.UUID;

/**
 * Port of the core: moves every row that points to a work onto another one,
 * for ALL accounts - which the JPA repositories cannot do ({@code @TenantId}).
 */
public interface WorkMergeStore {

    /** Stops any new row on these two works until the end of the transaction. */
    void lock(UUID keptId, UUID absorbedId);

    /**
     * @param sameVolumes the absorbed volumes that the kept work already has: absorbed id to kept id.
     *                    The other volumes change work and keep their id.
     */
    void move(UUID keptId, UUID absorbedId, Map<UUID, UUID> sameVolumes);

    void deleteAbsorbed(UUID absorbedId);
}
