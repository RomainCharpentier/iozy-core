package com.iozycore.core.application.review;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

/** The works typed by hand that nobody has confirmed yet. Shared, like the catalogue: no account in it. */
public interface WorkReviewStore {

    /** @param doubt why the model doubts; null while it has not answered */
    record Pending(UUID entityId, Instant createdAt, String doubt) {
    }

    void add(UUID entityId, Instant now);

    boolean isPending(UUID entityId);

    /** Oldest first. */
    List<Pending> pending();

    /** The works without an answer yet, never asked or asked before {@code askedBefore}, oldest first. */
    List<UUID> toAsk(Instant askedBefore, int limit);

    /** Remembers the question, and the doubt when there is one. */
    void asked(UUID entityId, Instant now, String doubt);

    /** The work is right. Idempotent. */
    void confirm(UUID entityId);
}
