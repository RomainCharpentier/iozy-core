package com.iozycore.core.gemini;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Primary;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.util.List;

/**
 * Stops the calls of an account above its {@link DailyAiLimit}, and answers 429 like a
 * spent quota. {@link GeminiClient} reads its cache first, so a cached answer never counts.
 */
@Component
@Primary
public class LimitedGeminiTransport implements GeminiTransport {

    private final GeminiTransport provider;
    private final DailyAiLimit limit;

    @Autowired
    public LimitedGeminiTransport(HttpGeminiTransport provider, DailyAiLimit limit) {
        this((GeminiTransport) provider, limit);
    }

    LimitedGeminiTransport(GeminiTransport provider, DailyAiLimit limit) {
        this.provider = provider;
        this.limit = limit;
    }

    @Override
    public Reply send(String apiKey, String model, String fallbackModel, String prompt,
                      List<GeminiRequests.InlineImage> images, String thinkingLevel, Duration timeout)
            throws Exception {
        return limit.tryUse()
                ? provider.send(apiKey, model, fallbackModel, prompt, images, thinkingLevel, timeout)
                : new Reply(429, "daily limit of the account");
    }
}
