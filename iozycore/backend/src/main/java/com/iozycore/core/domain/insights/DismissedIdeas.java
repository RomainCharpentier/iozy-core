package com.iozycore.core.domain.insights;

import java.util.List;
import java.util.UUID;

/** The ideas an account said no to: they are not proposed again. */
public interface DismissedIdeas {

    int MAX_TITLE = 500;

    /** Their titles, the oldest first. */
    List<String> of(UUID ownerId);

    void add(UUID ownerId, String title);

    void remove(UUID ownerId, String title);
}
