package com.iozycore.core.domain.work;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;

/**
 * The intention a work has when the collector never chose one (A-19.1).
 *
 * <p>A series is taken as continued when one has its last element already out,
 * or added something to it in the last {@link #MONTHS} months. Otherwise it is
 * kept as it is ({@link CollectorStatus#DROPPED}, "Je la garde telle quelle"):
 * its missing elements leave the list of what to buy. A status chosen by hand
 * is stored and never replaced by this rule.
 *
 * <p>Six months, measured on a real collection before the rule was coded
 * (question R3): three months set aside series one follows slowly.
 */
public final class DefaultCollectorStatus {

    public static final int MONTHS = 6;

    private DefaultCollectorStatus() {
    }

    public static CollectorStatus of(List<WorkElement> elements, Instant lastMovedAt, LocalDate today) {
        boolean hasCopy = elements.stream().anyMatch(e -> e.state() == WorkElement.State.OWNED);
        boolean lacksSome = elements.stream().anyMatch(e -> e.isLacking(today));
        // Nothing owned (a wish, a followed work) or nothing missing: no intention to guess.
        if (!hasCopy || !lacksSome) {
            return CollectorStatus.ONGOING;
        }
        WorkElement lastOut = elements.stream()
                .filter(e -> !e.optional() && !WorkElement.isUpcoming(e.releaseDate(), today))
                .reduce((first, second) -> second)
                .orElse(null);
        if (lastOut != null && lastOut.state() == WorkElement.State.OWNED) {
            return CollectorStatus.ONGOING;
        }
        Instant since = today.minusMonths(MONTHS).atStartOfDay(ZoneOffset.UTC).toInstant();
        return lastMovedAt != null && lastMovedAt.isAfter(since) ? CollectorStatus.ONGOING : CollectorStatus.DROPPED;
    }
}
