package com.iozycore.core.gemini;

import com.iozycore.core.application.DailyLimitReachedException;
import com.iozycore.core.testing.GeminiClients;
import com.iozycore.core.testing.InMemoryAiResponseCache;
import com.iozycore.core.testing.ScriptedGeminiTransport;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.stream.IntStream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** One account cannot use up the shared AI key: above its limit, nothing is sent. */
class DailyAiLimitTest {

    private static final AiCachePolicy KEPT = AiCachePolicy.shared("TEST", 1, Duration.ofDays(1));
    private static final GeminiClient.AnswerReader<String> AS_IS = Optional::of;

    private Instant now = Instant.parse("2026-12-24T10:00:00Z");
    private UUID owner = UUID.randomUUID();
    private final Clock clock = new Clock() {
        @Override
        public ZoneId getZone() {
            return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(ZoneId zone) {
            return this;
        }

        @Override
        public Instant instant() {
            return now;
        }
    };
    private final ScriptedGeminiTransport provider = new ScriptedGeminiTransport()
            .then(ScriptedGeminiTransport.answer("{}"));
    private final DailyAiLimit limit = new DailyAiLimit(2, () -> owner, clock);
    private final GeminiClient client = new GeminiClient(new GeminiClient.Settings(GeminiClients.TEST_KEY, "", ""),
            new LimitedGeminiTransport((GeminiTransport) provider, limit), new InMemoryAiResponseCache(), () -> owner, clock);

    @Test
    void above_the_limit_the_answer_is_a_spent_quota_and_nothing_is_sent() {
        client.ask(null, "one", AS_IS);
        assertThatCode(limit::refuseIfReached).doesNotThrowAnyException();
        client.ask(null, "two", AS_IS);

        assertThat(client.ask(null, "three", AS_IS).quotaExceeded()).isTrue();
        assertThat(provider.sends()).isEqualTo(2);
        assertThatThrownBy(limit::refuseIfReached).isInstanceOf(DailyLimitReachedException.class)
                .hasMessage("Limite du jour atteinte, reviens demain");
    }

    @Test
    void a_cached_answer_does_not_count_and_is_still_served_above_the_limit() {
        client.ask(KEPT, "same", AS_IS);
        client.ask(KEPT, "same", AS_IS);
        assertThat(client.ask(null, "other", AS_IS).hasValue()).isTrue();

        assertThat(client.ask(KEPT, "same", AS_IS).fromCache()).isTrue();
        assertThat(provider.sends()).isEqualTo(2);
    }

    @Test
    void another_account_keeps_its_own_share_and_a_new_day_in_paris_gives_it_back() {
        UUID first = owner;
        client.ask(null, "one", AS_IS);
        client.ask(null, "two", AS_IS);
        owner = UUID.randomUUID();
        assertThat(client.ask(null, "three", AS_IS).hasValue()).isTrue();

        owner = first;
        now = Instant.parse("2026-12-24T23:30:00Z");
        assertThat(client.ask(null, "four", AS_IS).hasValue()).isTrue();
    }

    @Test
    void calls_at_the_same_time_never_pass_the_limit() {
        DailyAiLimit shared = new DailyAiLimit(50, () -> owner, clock);
        AtomicInteger allowed = new AtomicInteger();

        IntStream.range(0, 1000).parallel().forEach(i -> {
            if (shared.tryUse()) {
                allowed.incrementAndGet();
            }
        });

        assertThat(allowed).hasValue(50);
    }
}
