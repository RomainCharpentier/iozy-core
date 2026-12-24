package com.iozycore.core.gemini;

import com.iozycore.core.application.DailyLimitReachedException;
import com.iozycore.core.infrastructure.multitenance.ProprietaireCourant;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;
import java.util.function.Supplier;

/**
 * How many questions each account sent to the shared AI key today. All the calls
 * without an account (visitors, background checks) share one count.
 */
// shortcut: counts live in memory, so a restart resets them and they hold for one instance only; move them to the database when a second instance runs
@Component
public class DailyAiLimit {

    private static final ZoneId ZONE = ZoneId.of("Europe/Paris");

    private final int maxPerDay;
    private final Supplier<UUID> currentOwner;
    private final Clock clock;
    private final Map<UUID, Integer> used = new HashMap<>();
    private LocalDate day;

    @Autowired
    public DailyAiLimit(@Value("${gemini.daily-calls-per-account:100}") int maxPerDay, ProprietaireCourant owner) {
        this(maxPerDay, owner::resolveCurrentTenantIdentifier, Clock.systemUTC());
    }

    public DailyAiLimit(int maxPerDay, Supplier<UUID> currentOwner, Clock clock) {
        this.maxPerDay = maxPerDay;
        this.currentOwner = currentOwner;
        this.clock = clock;
    }

    /** Counts one call for the current account; false, and nothing counted, when its day is used up. */
    synchronized boolean tryUse() {
        if (isReached()) {
            return false;
        }
        used.merge(currentOwner.get(), 1, Integer::sum);
        return true;
    }

    /** For a route left without an AI answer: says that the limit is the reason, when it is. */
    public void refuseIfReached() {
        if (isReached()) {
            throw new DailyLimitReachedException();
        }
    }

    private synchronized boolean isReached() {
        LocalDate today = LocalDate.ofInstant(clock.instant(), ZONE);
        if (!today.equals(day)) {
            day = today;
            used.clear();
        }
        return used.getOrDefault(currentOwner.get(), 0) >= maxPerDay;
    }
}
