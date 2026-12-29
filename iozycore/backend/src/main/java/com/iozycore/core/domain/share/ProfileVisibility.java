package com.iozycore.core.domain.share;

import java.util.UUID;

/** Whether the public page of an account (/u/pseudo) is open. Open unless its owner closed it. */
public interface ProfileVisibility {

    boolean isPublic(UUID ownerId);

    void setPublic(UUID ownerId, boolean open);

    /** Whether the page ranks the owned works by their ratings. Not unless its owner said so. */
    boolean showsRatings(UUID ownerId);

    void setShowsRatings(UUID ownerId, boolean shown);

    /** Whether the page has anything to show: an owned work, a wish or a favorite. Empty, it answers 404. */
    boolean showsSomething(UUID ownerId);
}
