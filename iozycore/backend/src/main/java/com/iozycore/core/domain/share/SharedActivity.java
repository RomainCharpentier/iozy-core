package com.iozycore.core.domain.share;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.UUID;

/**
 * What an account did with its works, and whether its friends may see it. Closed unless its owner opened it.
 * The comments are apart: each one is opened by itself, whatever the rest is.
 */
public interface SharedActivity {

    enum Kind { ADDED, RATED, FINISHED }

    /**
     * One work of one account, with the latest thing that happened to it.
     * Never a price or the hour: the day is enough.
     *
     * @param rating  null when the news carries none
     * @param comment null unless its author opened it to friends
     */
    record News(UUID ownerId, UUID entityId, UUID entityTypeId, String title, String coverImageUrl, Kind kind,
                Integer rating, String comment, LocalDate day) {
    }

    /**
     * A comment its author opened to friends, with its rating and nothing else of the experience: neither
     * "dropped" nor the day was opened. {@code variantId} null: the whole work.
     */
    record Comment(UUID ownerId, UUID variantId, Integer rating, String comment) {
    }

    boolean isShared(UUID ownerId);

    void setShared(UUID ownerId, boolean shared);

    /** The latest news of these accounts, the newest first, so many at most for one account and day. The caller has checked who may see them. */
    List<News> latest(Collection<UUID> ownerIds, int perDay, int limit);

    /** The comments these accounts opened on a work, the newest first. The caller has checked who may see them. */
    List<Comment> commentsOn(UUID entityId, Collection<UUID> ownerIds);
}
