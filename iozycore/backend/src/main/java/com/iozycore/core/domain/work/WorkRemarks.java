package com.iozycore.core.domain.work;

import java.util.Map;
import java.util.Optional;
import java.util.UUID;

/** What an account wants to remember about a work ("Mes remarques"): read by its author only. */
public interface WorkRemarks {

    /** The key that carries the remark among the attributes of a work, in an export file only. */
    String EXPORT_KEY = "note";

    Optional<String> find(UUID ownerId, UUID entityId);

    /** Every remark of the account, by work. */
    Map<UUID, String> of(UUID ownerId);

    /** A blank text removes the remark. */
    void save(UUID ownerId, UUID entityId, String text);
}
