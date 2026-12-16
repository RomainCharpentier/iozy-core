package com.iozycore.core.domain.share;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.UUID;

/** What an account did with its works, and whether its friends may see it. Closed unless its owner opened it. */
public interface SharedActivity {

    enum Kind { ADDED, RATED, FINISHED }

    /**
     * One work of one account, with the latest thing that happened to it.
     * Never a price, a comment, or the hour: the day is enough.
     *
     * @param rating null when the news carries none
     */
    record News(UUID ownerId, UUID entityId, String title, String coverImageUrl, Kind kind, Integer rating,
                LocalDate day) {
    }

    boolean isShared(UUID ownerId);

    void setShared(UUID ownerId, boolean shared);

    /** The latest news of these accounts, the newest first. The caller has checked who may see them. */
    List<News> latest(Collection<UUID> ownerIds, int limit);
}
