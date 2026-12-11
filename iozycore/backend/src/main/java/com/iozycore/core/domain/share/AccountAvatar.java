package com.iozycore.core.domain.share;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

/** The photo of an account, a square JPEG the server encoded itself. */
public interface AccountAvatar {

    Optional<Avatar> find(UUID ownerId);

    /** When the photo last changed, to tell a browser its copy is old; empty without photo. */
    Optional<Instant> updatedAt(UUID ownerId);

    void save(UUID ownerId, byte[] jpeg, Instant at);

    void delete(UUID ownerId);

    record Avatar(byte[] jpeg, Instant updatedAt) {
    }
}
