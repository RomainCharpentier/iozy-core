package com.iozycore.core.domain.user;

import java.time.Instant;
import java.util.Optional;

/** The accounts that wait for their address to be confirmed, known by the hash of their secret only. */
public interface PendingSignupRepository {

    /**
     * An account to be: well formed, its password already hashed.
     *
     * @param friendInvitation the hash of the friend link it came with, or null
     */
    record PendingSignup(String email, String passwordHash, String pseudo, String friendInvitation) {
    }

    /** Keeps a request, and forgets the ones that expired before {@code now}. */
    void add(String tokenHash, PendingSignup signup, Instant expiresAt, Instant now);

    /** Uses a link up, with every other request of its address. Empty when it is unknown, used or expired. */
    Optional<PendingSignup> consume(String tokenHash, Instant now);
}
