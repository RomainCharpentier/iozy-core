package com.iozycore.core.domain.work;

import com.iozycore.core.domain.insights.ReleaseDate;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

class DefaultCollectorStatusTest {

    private static final LocalDate TODAY = LocalDate.of(2026, 12, 5);
    private static final Instant LONG_AGO = Instant.parse("2025-01-10T10:00:00Z");
    private static final Instant LAST_MONTH = Instant.parse("2026-11-02T10:00:00Z");

    private static WorkElement owned(int n) {
        return new WorkElement("volume-" + n, "Tome " + n, n, null, WorkElement.State.OWNED, null, null, UUID.randomUUID());
    }

    private static WorkElement missing(int n) {
        return new WorkElement("volume-" + n, "Tome " + n, n, null, WorkElement.State.MISSING, null, null, null);
    }

    private static WorkElement upcoming(int n) {
        return new WorkElement("volume-" + n, "Tome " + n, n, null, WorkElement.State.MISSING,
                ReleaseDate.ofDay(TODAY.plusDays(10)), null, null);
    }

    @Test
    void keepsAsItIsASeriesUntouchedForSixMonthsThatLacksItsLastVolume() {
        assertThat(DefaultCollectorStatus.of(List.of(owned(1), owned(2), missing(3)), LONG_AGO, TODAY))
                .isEqualTo(CollectorStatus.DROPPED);
    }

    @Test
    void continuesASeriesWithSomethingAddedInTheLastSixMonths() {
        assertThat(DefaultCollectorStatus.of(List.of(owned(1), missing(2), missing(3)), LAST_MONTH, TODAY))
                .isEqualTo(CollectorStatus.ONGOING);
    }

    @Test
    void continuesASeriesWhoseLastVolumeOutIsOwnedEvenWithAGapAndANextOneToCome() {
        assertThat(DefaultCollectorStatus.of(List.of(owned(1), missing(2), owned(3), upcoming(4)), LONG_AGO, TODAY))
                .isEqualTo(CollectorStatus.ONGOING);
    }

    @Test
    void guessesNothingWithoutACopyOrWithNothingMissing() {
        assertThat(DefaultCollectorStatus.of(List.of(missing(1), missing(2)), LONG_AGO, TODAY))
                .isEqualTo(CollectorStatus.ONGOING);
        assertThat(DefaultCollectorStatus.of(List.of(owned(1), owned(2)), LONG_AGO, TODAY))
                .isEqualTo(CollectorStatus.ONGOING);
    }
}
