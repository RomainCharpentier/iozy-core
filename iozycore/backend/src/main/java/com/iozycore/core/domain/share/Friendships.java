package com.iozycore.core.domain.share;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

/** The links between accounts: one asks, the other accepts. Never filtered by owner: a link has two. */
public interface Friendships {

    /** {@code requester} asked {@code addressee}; {@code accepted} once the addressee said yes. */
    record Link(UUID requester, UUID addressee, boolean accepted) {

        public UUID other(UUID account) {
            return requester.equals(account) ? addressee : requester;
        }
    }

    /** The link between two accounts, whoever asked. */
    Optional<Link> between(UUID one, UUID other);

    /** Every link of an account, asked or received, waiting or accepted. */
    List<Link> of(UUID account);

    void request(UUID requester, UUID addressee);

    void accept(UUID requester, UUID addressee);

    /** Friends at once: both said yes elsewhere. A request that waits between them is accepted. */
    void befriend(UUID one, UUID other);

    /** Remove the link between two accounts, whoever asked: a request withdrawn, refused, or a friend removed. */
    void remove(UUID one, UUID other);
}
