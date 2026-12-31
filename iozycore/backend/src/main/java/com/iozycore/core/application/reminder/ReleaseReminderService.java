package com.iozycore.core.application.reminder;

import com.iozycore.core.application.insights.ReleaseCalendarService;
import com.iozycore.core.application.share.ReadOnBehalfOf;
import com.iozycore.core.domain.insights.ReleaseDate;
import com.iozycore.core.domain.insights.ReleaseEntry;
import com.iozycore.core.domain.reminder.PushSender;
import com.iozycore.core.domain.reminder.ReminderDevices;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Tells a browser, the day it happens, that a missing or wished release is out:
 * one message a day at most, between nine and nine. It wakes up often and works
 * once, so that a machine switched on at noon still tells it.
 */
@Service
@Slf4j
public class ReleaseReminderService {

    private static final ZoneId ZONE = ZoneId.of("Europe/Paris");
    static final int FROM_HOUR = 9;
    static final int TO_HOUR = 21;

    /** What the notification says, and the screen it opens. */
    public record Reminder(String title, String body, String path) {
    }

    private final ReminderDevices devices;
    private final PushSender sender;
    private final ReleaseCalendarService calendar;
    private final ReadOnBehalfOf readOnBehalfOf;
    private final boolean enabled;

    public ReleaseReminderService(ReminderDevices devices, PushSender sender, ReleaseCalendarService calendar,
                                  ReadOnBehalfOf readOnBehalfOf,
                                  @Value("${iozycore.reminders.enabled:true}") boolean enabled) {
        this.devices = devices;
        this.sender = sender;
        this.calendar = calendar;
        this.readOnBehalfOf = readOnBehalfOf;
        this.enabled = enabled;
    }

    public String publicKey() {
        return sender.publicKey();
    }

    public boolean isOn(UUID ownerId, String endpoint) {
        return devices.isOn(ownerId, endpoint);
    }

    public void set(UUID ownerId, String endpoint, boolean on) {
        if (!on) {
            devices.remove(ownerId, endpoint);
            return;
        }
        if (!sender.accepts(endpoint)) {
            throw new IllegalArgumentException("Ce navigateur utilise un service de notifications inconnu.");
        }
        devices.add(ownerId, endpoint);
    }

    /** The reminder of the day for the current owner. */
    public Optional<Reminder> today() {
        return of(LocalDate.now(ZONE));
    }

    @Scheduled(initialDelayString = "${iozycore.reminders.initial-delay-ms:90000}",
               fixedDelayString = "${iozycore.reminders.every-ms:1800000}")
    public void scheduled() {
        if (!enabled) {
            return;
        }
        try {
            run(LocalDateTime.now(ZONE));
        } catch (RuntimeException e) {
            // A background job must never take the application down with it.
            log.warn("Release reminders failed: {}", e.getMessage());
        }
    }

    void run(LocalDateTime now) {
        if (now.getHour() < FROM_HOUR || now.getHour() >= TO_HOUR) {
            return;
        }
        LocalDate day = now.toLocalDate();
        Map<UUID, Boolean> somethingToSay = new HashMap<>();
        for (ReminderDevices.Device device : devices.waiting(day)) {
            try {
                if (!somethingToSay.computeIfAbsent(device.ownerId(),
                        owner -> readOnBehalfOf.run(owner, () -> of(day).isPresent()))) {
                    continue;
                }
                switch (sender.wake(device.endpoint())) {
                    case SENT -> devices.markSent(device.endpoint(), day);
                    case GONE -> devices.remove(device.ownerId(), device.endpoint());
                    case FAILED -> { } // The next run tries again.
                }
            } catch (RuntimeException e) {
                log.warn("Release reminder not sent to one browser: {}", e.getMessage());
            }
        }
    }

    private Optional<Reminder> of(LocalDate day) {
        // A release known to the month only has no day to tell.
        List<ReleaseEntry> out = calendar.releasesBetween(day, day).entries().stream()
                .filter(entry -> entry.date().precision() == ReleaseDate.Precision.DAY)
                .filter(entry -> entry.relation() != ReleaseEntry.Relation.OWNED)
                .toList();
        if (out.isEmpty()) {
            return Optional.empty();
        }
        if (out.size() == 1) {
            ReleaseEntry only = out.getFirst();
            return Optional.of(new Reminder(only.entityTitle(), only.volumeNumber() == null ? "Sort aujourd’hui"
                    : "Le tome " + only.volumeNumber() + " sort aujourd’hui", "/entity/" + only.entityId()));
        }
        String names = out.stream()
                .map(entry -> entry.volumeNumber() == null ? entry.entityTitle() : entry.entityTitle() + " " + entry.volumeNumber())
                .collect(Collectors.joining(", "));
        return Optional.of(new Reminder(out.size() + " sorties aujourd’hui", names, "/to-buy?vue=frise"));
    }
}
