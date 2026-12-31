package com.iozycore.core.application.reminder;

import com.iozycore.core.application.insights.ReleaseCalendarService;
import com.iozycore.core.application.share.ReadOnBehalfOf;
import com.iozycore.core.domain.insights.ReleaseCalendar;
import com.iozycore.core.domain.insights.ReleaseDate;
import com.iozycore.core.domain.insights.ReleaseEntry;
import com.iozycore.core.domain.reminder.PushSender;
import com.iozycore.core.domain.reminder.ReminderDevices;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.function.Supplier;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ReleaseReminderServiceTest {

    private static final UUID WORK = UUID.randomUUID();
    private static final UUID OWNER = UUID.randomUUID();
    private static final LocalDateTime MORNING = LocalDate.of(2026, 12, 4).atTime(9, 10);

    /** What happened, in order: "wake phone", "sent phone 2026-12-04", "remove phone", "add x". */
    private final List<String> log = new ArrayList<>();
    private PushSender.Outcome answer = PushSender.Outcome.SENT;
    private List<ReleaseEntry> out = List.of();

    private final ReminderDevices devices = new ReminderDevices() {
        @Override
        public boolean isOn(UUID ownerId, String endpoint) {
            return true;
        }

        @Override
        public void add(UUID ownerId, String endpoint) {
            log.add("add " + endpoint);
        }

        @Override
        public void remove(UUID ownerId, String endpoint) {
            log.add("remove " + endpoint);
        }

        @Override
        public List<Device> waiting(LocalDate day) {
            return List.of(new Device(OWNER, "phone"));
        }

        @Override
        public void markSent(String endpoint, LocalDate day) {
            log.add("sent " + endpoint + " " + day);
        }
    };
    private final PushSender sender = new PushSender() {
        @Override
        public String publicKey() {
            return "key";
        }

        @Override
        public boolean accepts(String endpoint) {
            return false;
        }

        @Override
        public Outcome wake(String endpoint) {
            log.add("wake " + endpoint);
            return answer;
        }
    };
    private final ReleaseCalendarService calendar = new ReleaseCalendarService(null, null, null, null, null, null, List.of()) {
        @Override
        public ReleaseCalendar releasesBetween(LocalDate from, LocalDate to) {
            return new ReleaseCalendar(from, to, out);
        }
    };
    private final ReleaseReminderService service = new ReleaseReminderService(devices, sender, calendar, new ReadOnBehalfOf() {
        @Override
        public <T> T run(UUID ownerId, Supplier<T> work) {
            return work.get();
        }
    }, true);

    private static ReleaseEntry release(String title, Integer volume, ReleaseDate date, ReleaseEntry.Relation relation) {
        return new ReleaseEntry(date, WORK, title, UUID.randomUUID(), "", volume, null, null, relation, "test");
    }

    private void comesOut(ReleaseEntry... entries) {
        out = List.of(entries);
    }

    private static final ReleaseDate TODAY = ReleaseDate.ofDay(MORNING.toLocalDate());

    @Test
    void one_release_opens_its_work_and_several_open_the_calendar() {
        comesOut(release("Berserk", 43, TODAY, ReleaseEntry.Relation.MISSING));
        assertThat(service.today()).contains(new ReleaseReminderService.Reminder("Berserk", "Le tome 43 sort aujourd’hui", "/entity/" + WORK));

        comesOut(release("Berserk", 43, TODAY, ReleaseEntry.Relation.MISSING), release("GTA VI", null, TODAY, ReleaseEntry.Relation.WANTED));
        assertThat(service.today()).contains(new ReleaseReminderService.Reminder("2 sorties aujourd’hui", "Berserk 43, GTA VI", "/to-buy?vue=frise"));
    }

    @Test
    void says_nothing_of_what_is_owned_or_known_to_the_month_only() {
        comesOut(release("Berserk", 43, TODAY, ReleaseEntry.Relation.OWNED),
                release("Dandadan", 17, ReleaseDate.ofMonth(YearMonth.of(2026, 12)), ReleaseEntry.Relation.MISSING));

        service.run(MORNING);

        assertThat(service.today()).isEmpty();
        assertThat(log).isEmpty();
    }

    @Test
    void wakes_a_browser_once_forgets_a_dead_one_and_tries_a_failure_again() {
        comesOut(release("Berserk", 43, TODAY, ReleaseEntry.Relation.MISSING));
        answer = PushSender.Outcome.FAILED;
        service.run(MORNING);
        answer = PushSender.Outcome.SENT;
        service.run(MORNING);
        answer = PushSender.Outcome.GONE;
        service.run(MORNING);

        assertThat(log).containsExactly("wake phone", "wake phone", "sent phone 2026-12-04", "wake phone", "remove phone");
    }

    @Test
    void never_wakes_anybody_at_night() {
        comesOut(release("Berserk", 43, TODAY, ReleaseEntry.Relation.MISSING));
        service.run(MORNING.withHour(3));
        service.run(MORNING.withHour(22));
        assertThat(log).isEmpty();
    }

    @Test
    void refuses_an_address_that_is_not_a_push_service() {
        assertThatThrownBy(() -> service.set(OWNER, "https://192.0.2.1/", true)).isInstanceOf(IllegalArgumentException.class);
        assertThat(log).isEmpty();
    }
}
