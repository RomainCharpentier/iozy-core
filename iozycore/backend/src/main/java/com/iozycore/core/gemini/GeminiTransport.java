package com.iozycore.core.gemini;

import java.time.Duration;
import java.util.List;

/**
 * Sends one {@code generateContent} request and returns the raw reply. The
 * real one goes over HTTP ({@link HttpGeminiTransport}); tests give a fake
 * one, so that no test ever calls the network.
 */
public interface GeminiTransport {

    /** The HTTP status and the body, as Gemini sent them (after the retries and the fallback model). */
    record Reply(int status, String body) {
    }

    /** {@code thinkingLevel}: how much the model thinks before it writes; null keeps the model's default. */
    Reply send(String apiKey, String model, String fallbackModel, String prompt,
               List<GeminiRequests.InlineImage> images, String thinkingLevel, Duration timeout) throws Exception;
}
