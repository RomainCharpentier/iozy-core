package com.iozycore.core.domain.share;

import java.util.List;
import java.util.UUID;

/** The works an account put in its favorites, shown first on its profile (its public page). */
public interface FavoriteWorks {

    /** One row of the profile (owner, 2026-12-15): more would no longer be a choice. */
    int MAX = 10;

    /** The favorite works of an owner, the oldest first. */
    List<UUID> of(UUID ownerId);

    void add(UUID ownerId, UUID entityId);

    /** Puts a work back just before another favorite; last when that one is no longer there. */
    void addBefore(UUID ownerId, UUID entityId, UUID next);

    void remove(UUID ownerId, UUID entityId);
}
