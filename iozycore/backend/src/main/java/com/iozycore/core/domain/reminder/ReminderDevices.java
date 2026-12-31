package com.iozycore.core.domain.reminder;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/** The browsers that asked for the release reminder. A browser is known by its push address. */
public interface ReminderDevices {

    record Device(UUID ownerId, String endpoint) {
    }

    boolean isOn(UUID ownerId, String endpoint);

    /** A browser signed in to another account now follows this one. */
    void add(UUID ownerId, String endpoint);

    void remove(UUID ownerId, String endpoint);

    /** The browsers not told anything that day, those of one account together. */
    List<Device> waiting(LocalDate day);

    void markSent(String endpoint, LocalDate day);
}
