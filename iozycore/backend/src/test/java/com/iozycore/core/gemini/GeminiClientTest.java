package com.iozycore.core.gemini;

import com.iozycore.core.domain.shared.DefaultOwner;
import com.iozycore.core.testing.GeminiClients;
import com.iozycore.core.testing.InMemoryAiResponseCache;
import com.iozycore.core.testing.ScriptedGeminiTransport;
import org.junit.jupiter.api.Test;

import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicReference;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * The cache in front of Gemini: the same question twice reaches the provider
 * once; a refusal or an unreadable answer is never kept; a per-account answer
 * stays with its account. No Mockito and no network: a scripted transport
 * counts the sends.
 */
class GeminiClientTest {

    private static final AiCachePolicy SHARED = AiCachePolicy.shared("TEST", 1, Duration.ofDays(10));
    private static final AiCachePolicy PRIVATE = AiCachePolicy.perAccount("TEST_PRIVATE", 1, Duration.ofDays(10));
    private static final GeminiClient.AnswerReader<String> AS_IS = text -> Optional.of(text);
    private static final UUID ALICE = UUID.fromString("00000000-0000-0000-0000-00000000a11c");
    private static final UUID BOB = UUID.fromString("00000000-0000-0000-0000-000000000b0b");

    /** A clock the test moves forward. */
    private static final class MovingClock extends Clock {
        private Instant now = Instant.parse("2026-12-04T10:00:00Z");

        void advance(Duration duration) {
            now = now.plus(duration);
        }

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
    }

    private final ScriptedGeminiTransport transport = new ScriptedGeminiTransport();
    private final InMemoryAiResponseCache cache = new InMemoryAiResponseCache();
    private final MovingClock clock = new MovingClock();
    private final AtomicReference<UUID> owner = new AtomicReference<>(ALICE);
    private final GeminiClient client = GeminiClients.scripted(transport, cache, owner::get, clock);

    @Test
    void a_second_identical_question_does_not_reach_the_provider() {
        transport.then(ScriptedGeminiTransport.answer("{\"a\":1}"));

        AiAnswer<String> first = client.ask(SHARED, "Death Note, Black Édition", AS_IS);
        AiAnswer<String> second = client.ask(SHARED, "Death Note, Black Édition", AS_IS);

        assertThat(transport.sends()).isEqualTo(1);
        assertThat(first.value()).isEqualTo("{\"a\":1}");
        assertThat(first.fromCache()).isFalse();
        assertThat(second.value()).isEqualTo("{\"a\":1}");
        assertThat(second.fromCache()).isTrue();
        assertThat(second.cachedAt()).isEqualTo(clock.instant());
    }

    @Test
    void the_input_is_normalised_case_and_spacing_do_not_make_a_new_question() {
        transport.then(ScriptedGeminiTransport.answer("{}"));

        client.ask(SHARED, "Death Note,  Black Édition ", AS_IS);
        AiAnswer<String> again = client.ask(SHARED, "death note, black édition", AS_IS);

        assertThat(transport.sends()).isEqualTo(1);
        assertThat(again.fromCache()).isTrue();
    }

    @Test
    void another_input_another_prompt_version_or_another_model_asks_again() {
        transport.then(ScriptedGeminiTransport.answer("{}"));

        client.ask(SHARED, "Death Note", AS_IS);
        client.ask(SHARED, "Bakuman", AS_IS);
        client.ask(AiCachePolicy.shared("TEST", 2, Duration.ofDays(10)), "Death Note", AS_IS);
        GeminiClient otherModel = new GeminiClient(new GeminiClient.Settings("k", "gemini-other", ""), transport,
                cache, owner::get, clock);
        otherModel.ask(SHARED, "Death Note", AS_IS);

        assertThat(transport.sends()).isEqualTo(4);
    }

    @Test
    void the_images_are_part_of_the_question() {
        transport.then(ScriptedGeminiTransport.answer("{}"));
        GeminiRequests.InlineImage photo = new GeminiRequests.InlineImage("image/jpeg",
                "photo-1".getBytes(StandardCharsets.UTF_8));
        GeminiRequests.InlineImage other = new GeminiRequests.InlineImage("image/jpeg",
                "photo-2".getBytes(StandardCharsets.UTF_8));

        client.ask(PRIVATE, "Lis", List.of(photo), Duration.ofSeconds(1), AS_IS);
        AiAnswer<String> same = client.ask(PRIVATE, "Lis", List.of(photo), Duration.ofSeconds(1), AS_IS);
        AiAnswer<String> different = client.ask(PRIVATE, "Lis", List.of(other), Duration.ofSeconds(1), AS_IS);

        assertThat(same.fromCache()).isTrue();
        assertThat(different.fromCache()).isFalse();
        assertThat(transport.sends()).isEqualTo(2);
    }

    @Test
    void a_quota_an_overload_or_an_unreadable_answer_is_never_kept() {
        transport.then(ScriptedGeminiTransport.status(429))
                .then(ScriptedGeminiTransport.status(503))
                .then(ScriptedGeminiTransport.answer("not what was asked"))
                .then(ScriptedGeminiTransport.answer("{\"ok\":true}"));
        GeminiClient.AnswerReader<String> jsonOnly = text -> text.startsWith("{") ? Optional.of(text) : Optional.empty();

        AiAnswer<String> quota = client.ask(SHARED, "Death Note", jsonOnly);
        AiAnswer<String> overloaded = client.ask(SHARED, "Death Note", jsonOnly);
        AiAnswer<String> unreadable = client.ask(SHARED, "Death Note", jsonOnly);
        assertThat(cache.size()).isZero();

        AiAnswer<String> answered = client.ask(SHARED, "Death Note", jsonOnly);
        AiAnswer<String> kept = client.ask(SHARED, "Death Note", jsonOnly);

        assertThat(quota.quotaExceeded()).isTrue();
        assertThat(quota.hasValue()).isFalse();
        assertThat(overloaded.status()).isEqualTo(503);
        assertThat(unreadable.hasValue()).isFalse();
        assertThat(answered.value()).isEqualTo("{\"ok\":true}");
        assertThat(kept.fromCache()).isTrue();
        assertThat(transport.sends()).isEqualTo(4);
    }

    @Test
    void an_answer_expires_after_its_time_to_live() {
        transport.then(ScriptedGeminiTransport.answer("{\"v\":1}")).then(ScriptedGeminiTransport.answer("{\"v\":2}"));

        client.ask(SHARED, "Death Note", AS_IS);
        clock.advance(Duration.ofDays(9));
        assertThat(client.ask(SHARED, "Death Note", AS_IS).fromCache()).isTrue();
        clock.advance(Duration.ofDays(2));
        AiAnswer<String> renewed = client.ask(SHARED, "Death Note", AS_IS);

        assertThat(renewed.fromCache()).isFalse();
        assertThat(renewed.value()).isEqualTo("{\"v\":2}");
        assertThat(transport.sends()).isEqualTo(2);
    }

    @Test
    void a_per_account_answer_stays_with_its_account() {
        transport.then(ScriptedGeminiTransport.answer("{}"));

        client.ask(PRIVATE, "Mes photos", AS_IS);
        owner.set(BOB);
        AiAnswer<String> bob = client.ask(PRIVATE, "Mes photos", AS_IS);
        owner.set(ALICE);
        AiAnswer<String> alice = client.ask(PRIVATE, "Mes photos", AS_IS);

        assertThat(bob.fromCache()).isFalse();
        assertThat(alice.fromCache()).isTrue();
        assertThat(cache.rowsOf(ALICE)).isEqualTo(1);
        assertThat(cache.rowsOf(BOB)).isEqualTo(1);
        assertThat(cache.rowsOf(null)).isZero();
        assertThat(transport.sends()).isEqualTo(2);
    }

    @Test
    void without_a_known_account_a_per_account_answer_is_not_cached() {
        transport.then(ScriptedGeminiTransport.answer("{}"));
        owner.set(DefaultOwner.PERSONNE);

        client.ask(PRIVATE, "Mes photos", AS_IS);
        client.ask(PRIVATE, "Mes photos", AS_IS);

        assertThat(cache.size()).isZero();
        assertThat(transport.sends()).isEqualTo(2);
    }

    @Test
    void a_shared_answer_is_shared_by_all_accounts() {
        transport.then(ScriptedGeminiTransport.answer("{}"));

        client.ask(SHARED, "Death Note", AS_IS);
        owner.set(BOB);

        assertThat(client.ask(SHARED, "Death Note", AS_IS).fromCache()).isTrue();
        assertThat(cache.rowsOf(null)).isEqualTo(1);
    }

    @Test
    void without_a_policy_nothing_is_cached() {
        transport.then(ScriptedGeminiTransport.answer("{}"));

        client.ask(null, "Mes idées", AS_IS);
        client.ask(null, "Mes idées", AS_IS);

        assertThat(cache.size()).isZero();
        assertThat(transport.sends()).isEqualTo(2);
    }

    @Test
    void a_kept_answer_the_reader_no_longer_accepts_is_asked_again() {
        transport.then(ScriptedGeminiTransport.answer("old")).then(ScriptedGeminiTransport.answer("{\"new\":1}"));
        client.ask(SHARED, "Death Note", AS_IS);

        AiAnswer<String> answer = client.ask(SHARED, "Death Note",
                text -> text.startsWith("{") ? Optional.of(text) : Optional.empty());

        assertThat(answer.fromCache()).isFalse();
        assertThat(answer.value()).isEqualTo("{\"new\":1}");
    }

    @Test
    void without_a_key_nothing_is_sent() {
        AiAnswer<String> answer = GeminiClients.withoutKey().ask(SHARED, "Death Note", AS_IS);

        assertThat(answer.status()).isEqualTo(AiAnswer.NOT_CONFIGURED);
        assertThat(answer.hasValue()).isFalse();
    }

    @Test
    void a_broken_cache_does_not_stop_the_question() {
        AiResponseCache broken = new AiResponseCache() {
            @Override
            public Optional<Entry> find(String cacheKey, UUID ownerId, Instant now) {
                throw new IllegalStateException("database down");
            }

            @Override
            public void store(String cacheKey, UUID ownerId, String kind, String model, int promptVersion,
                              String answer, Instant createdAt, Instant expiresAt) {
                throw new IllegalStateException("database down");
            }
        };
        transport.then(ScriptedGeminiTransport.answer("{}"));

        AiAnswer<String> answer = GeminiClients.scripted(transport, broken).ask(SHARED, "Death Note", AS_IS);

        assertThat(answer.value()).isEqualTo("{}");
    }
}
