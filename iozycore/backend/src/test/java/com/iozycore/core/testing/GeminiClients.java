package com.iozycore.core.testing;

import com.iozycore.core.gemini.AiResponseCache;
import com.iozycore.core.gemini.GeminiClient;

import java.time.Clock;
import java.util.UUID;
import java.util.function.Supplier;

/** Ready-made {@link GeminiClient}s for tests: never a real network call. */
public final class GeminiClients {

    public static final String TEST_KEY = "test-key";

    private GeminiClients() {
    }

    /** No key: the client is off and never sends. */
    public static GeminiClient withoutKey() {
        return new GeminiClient(new GeminiClient.Settings("", "", ""), new ScriptedGeminiTransport(),
                new InMemoryAiResponseCache(), () -> null, Clock.systemUTC());
    }

    /** A key, a scripted transport and a cache, on behalf of {@code owner}. */
    public static GeminiClient scripted(ScriptedGeminiTransport transport, AiResponseCache cache,
                                        Supplier<UUID> owner, Clock clock) {
        return new GeminiClient(new GeminiClient.Settings(TEST_KEY, "", ""), transport, cache, owner, clock);
    }

    public static GeminiClient scripted(ScriptedGeminiTransport transport, AiResponseCache cache) {
        return scripted(transport, cache, () -> null, Clock.systemUTC());
    }
}
