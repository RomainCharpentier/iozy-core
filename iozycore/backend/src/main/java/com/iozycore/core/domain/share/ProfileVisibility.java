package com.iozycore.core.domain.share;

import java.util.UUID;

/** Whether the public page of an account (/u/pseudo) is open. Open unless its owner closed it. */
public interface ProfileVisibility {

    boolean isPublic(UUID ownerId);

    void setPublic(UUID ownerId, boolean open);
}
