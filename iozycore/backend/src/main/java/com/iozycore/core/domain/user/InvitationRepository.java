package com.iozycore.core.domain.user;

import java.time.Instant;
import java.util.UUID;

/** The waiting invitation links, known by the hash of their secret only. */
public interface InvitationRepository {

    /** Keeps a new link, and forgets the ones that expired before {@code now}. */
    void add(String tokenHash, UUID createdBy, Instant expiresAt, Instant now);

    boolean isWaiting(String tokenHash, Instant now);

    /** Uses a link up. False when it is unknown, already used or expired: one caller only gets true. */
    boolean consume(String tokenHash, Instant now);
}
