package com.iozycore.integration;

import com.iozycore.core.gemini.AiAnswer;
import com.iozycore.core.gemini.AiCachePolicy;
import com.iozycore.core.gemini.GeminiClient;
import com.iozycore.core.infrastructure.persistence.admin.JdbcDonneesParProprietaire;
import com.iozycore.core.infrastructure.persistence.ai.JdbcAiResponseCache;
import com.iozycore.core.testing.GeminiClients;
import com.iozycore.core.testing.ScriptedGeminiTransport;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * The AI answer cache on a real PostgreSQL (V51): it keeps answers across
 * clients (as across restarts), one row per key and scope, and an account
 * never reads another's rows. No network: the transport is scripted.
 */
class AiResponseCacheIntegrationTest extends PostgresIntegrationTest {

    private static final String KEY = "a".repeat(64);
    private static final UUID ALICE = UUID.fromString("00000000-0000-0000-0000-0000000a11ce");
    private static final UUID BOB = UUID.fromString("00000000-0000-0000-0000-000000000b0b");
    private static final Instant NOW = Instant.parse("2026-12-04T10:00:00Z");

    @Autowired
    private JdbcAiResponseCache cache;

    @Autowired
    private JdbcDonneesParProprietaire accountData;

    @Autowired
    private JdbcTemplate jdbc;

    private void store(UUID owner, String answer) {
        cache.store(KEY, owner, "TEST", "gemini-test", 1, answer, NOW, NOW.plus(Duration.ofDays(1)));
    }

    @Test
    void a_shared_answer_is_found_again_until_it_expires() {
        store(null, "{\"v\":1}");

        assertThat(cache.find(KEY, null, NOW.plusSeconds(60))).map(entry -> entry.answer()).contains("{\"v\":1}");
        assertThat(cache.find(KEY, null, NOW.plusSeconds(60))).map(entry -> entry.createdAt()).contains(NOW);
        assertThat(cache.find(KEY, null, NOW.plus(Duration.ofDays(2)))).isEmpty();
    }

    @Test
    void storing_again_replaces_the_row_shared_or_private() {
        store(null, "{\"v\":1}");
        store(null, "{\"v\":2}");
        store(ALICE, "{\"a\":1}");
        store(ALICE, "{\"a\":2}");

        assertThat(jdbc.queryForObject("SELECT count(*) FROM ai_response_cache WHERE cache_key = ?", Long.class, KEY))
                .isEqualTo(2);
        assertThat(cache.find(KEY, null, NOW)).map(entry -> entry.answer()).contains("{\"v\":2}");
        assertThat(cache.find(KEY, ALICE, NOW)).map(entry -> entry.answer()).contains("{\"a\":2}");
    }

    @Test
    void an_account_reads_its_own_rows_only_and_a_shared_lookup_reads_no_account_row() {
        store(ALICE, "{\"alice\":true}");

        assertThat(cache.find(KEY, ALICE, NOW)).isPresent();
        assertThat(cache.find(KEY, BOB, NOW)).isEmpty();
        assertThat(cache.find(KEY, null, NOW)).isEmpty();
    }

    @Test
    void a_deleted_account_takes_its_answers_along_and_leaves_the_shared_ones() {
        store(ALICE, "{\"alice\":true}");
        store(null, "{\"shared\":true}");

        accountData.effacerToutCeQuiAppartientA(ALICE);

        assertThat(cache.find(KEY, ALICE, NOW)).isEmpty();
        assertThat(cache.find(KEY, null, NOW)).isPresent();
    }

    @Test
    void a_second_client_like_after_a_restart_does_not_ask_gemini_again() {
        AiCachePolicy policy = AiCachePolicy.shared("TEST_RESTART", 1, Duration.ofDays(30));
        ScriptedGeminiTransport before = new ScriptedGeminiTransport()
                .then(ScriptedGeminiTransport.answer("{\"publisher\":\"Kana\"}"));
        ScriptedGeminiTransport after = new ScriptedGeminiTransport();

        AiAnswer<String> first = GeminiClients.scripted(before, cache, () -> ALICE, Clock.systemUTC())
                .ask(policy, "Death Note, Black Édition", Optional::of);
        GeminiClient restarted = GeminiClients.scripted(after, cache, () -> BOB, Clock.systemUTC());
        AiAnswer<String> second = restarted.ask(policy, "Death Note, Black Édition", Optional::of);

        assertThat(first.fromCache()).isFalse();
        assertThat(second.fromCache()).isTrue();
        assertThat(second.value()).isEqualTo("{\"publisher\":\"Kana\"}");
        assertThat(after.sends()).isZero();
    }
}
