package com.iozycore.core.domain.user;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

/** The waiting invitation links, known by the hash of their secret only. */
public interface InvitationRepository {

    /** Keeps a new link, and forgets the ones that expired before {@code now}. */
    void add(String tokenHash, UUID createdBy, Instant expiresAt, Instant now);

    /** The same, for a link that also makes a friend of its author. */
    void addForFriend(String tokenHash, UUID createdBy, Instant expiresAt, Instant now);

    /** The author of a waiting friend link, administrator or not. */
    Optional<UUID> friendAuthor(String tokenHash, Instant now);

    /** Uses a friend link up, and says who made it. Empty when it is unknown, already used or expired. */
    Optional<UUID> consumeForFriend(String tokenHash, Instant now);

    /** Whether a link can create an account: only an administrator's can. */
    boolean isWaiting(String tokenHash, Instant now);

    /** Uses a link up. False when it is unknown, already used or expired: one caller only gets true. */
    boolean consume(String tokenHash, Instant now);
}
