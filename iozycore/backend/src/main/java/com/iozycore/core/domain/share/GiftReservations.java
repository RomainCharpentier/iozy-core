package com.iozycore.core.domain.share;

import java.util.List;
import java.util.UUID;

/** Who gives which wish of a friend. Never filtered by owner: the giver and the owner are two accounts. */
public interface GiftReservations {

    /** A wish of someone: {@code label} names the volume, null for the whole work; {@code giver} null while free. */
    record Wish(UUID id, UUID entityId, String label, UUID giver) {
    }

    /** Every wish of an account, taken or free; the volumes of a work in their order. */
    List<Wish> of(UUID owner);

    /** @return false when someone else took it first */
    boolean take(UUID wish, UUID giver);

    /** Nothing happens when the wish is not taken by this account. */
    void release(UUID wish, UUID giver);

    /** Two accounts are no longer friends: what each was to give the other is free again. */
    void releaseBetween(UUID one, UUID other);
}
