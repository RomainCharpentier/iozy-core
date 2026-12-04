package com.iozycore.core.gemini;

import java.time.Duration;

/**
 * How long the answer to one kind of question may be reused, and for whom.
 *
 * <p>The key of a cached answer is built from the kind, the prompt version, the
 * model and the normalised input. The prompt text is part of the input, so a
 * changed prompt never reads an old answer. Raise {@code promptVersion} when
 * only the way the answer is read changes.
 *
 * @param kind          short name of the question, stored with the answer (for example {@code EDITION_SHEET})
 * @param promptVersion raised when the prompt or the reading of its answer changes
 * @param ttl           how long an answer stays valid
 * @param perAccount    true when the input holds the account's own data (its photos): the answer
 *                      is then stored for this account only, and never without a known account
 */
public record AiCachePolicy(String kind, int promptVersion, Duration ttl, boolean perAccount) {

    public AiCachePolicy {
        if (kind == null || kind.isBlank() || kind.length() > 32) {
            throw new IllegalArgumentException("kind must have 1 to 32 characters");
        }
        if (ttl == null || ttl.isNegative() || ttl.isZero()) {
            throw new IllegalArgumentException("ttl must be positive");
        }
    }

    /** An answer that depends on the shared catalog only: one copy for all accounts. */
    public static AiCachePolicy shared(String kind, int promptVersion, Duration ttl) {
        return new AiCachePolicy(kind, promptVersion, ttl, false);
    }

    /** An answer built from the account's own data: kept for this account only. */
    public static AiCachePolicy perAccount(String kind, int promptVersion, Duration ttl) {
        return new AiCachePolicy(kind, promptVersion, ttl, true);
    }
}
