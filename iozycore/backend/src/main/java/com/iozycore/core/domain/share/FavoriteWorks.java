package com.iozycore.core.domain.share;

import java.util.List;
import java.util.UUID;

/** The works an account put in its favorites, shown first on its profile (its public page). */
public interface FavoriteWorks {

    /** The favorite works of an owner, the oldest first. */
    List<UUID> of(UUID ownerId);

    void add(UUID ownerId, UUID entityId);

    void remove(UUID ownerId, UUID entityId);
}
