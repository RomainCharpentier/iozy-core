package com.iozycore.core.testing;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.iozycore.core.gemini.GeminiRequests;
import com.iozycore.core.gemini.GeminiTransport;

import java.time.Duration;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.List;
import java.util.Map;

/**
 * A Gemini that never leaves the test: it plays back scripted replies, in
 * order (the last one again when the script runs out), and counts the sends.
 * The count is what proves that a cached answer did not reach the provider.
 */
public class ScriptedGeminiTransport implements GeminiTransport {

    private final Deque<Reply> script = new ArrayDeque<>();
    private Reply last = new Reply(500, "{}");
    private final List<String> prompts = new ArrayList<>();
    private final List<String> models = new ArrayList<>();
    private final List<String> thinkingLevels = new ArrayList<>();

    /** The generateContent envelope around the model's text, as Gemini sends it. */
    public static Reply answer(String modelText) {
        try {
            String body = new ObjectMapper().writeValueAsString(Map.of("candidates", List.of(
                    Map.of("content", Map.of("parts", List.of(Map.of("text", modelText)))))));
            return new Reply(200, body);
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }

    public static Reply status(int status) {
        return new Reply(status, "{\"error\":{\"code\":" + status + "}}");
    }

    public ScriptedGeminiTransport then(Reply reply) {
        script.add(reply);
        return this;
    }

    @Override
    public Reply send(String apiKey, String model, String fallbackModel, String prompt,
                      List<GeminiRequests.InlineImage> images, String thinkingLevel, Duration timeout) {
        prompts.add(prompt);
        models.add(model);
        thinkingLevels.add(thinkingLevel);
        if (!script.isEmpty()) {
            last = script.poll();
        }
        return last;
    }

    public int sends() {
        return prompts.size();
    }

    public List<String> prompts() {
        return prompts;
    }

    /** The thinking level of each send, null when the model's default was kept. */
    public List<String> thinkingLevels() {
        return thinkingLevels;
    }
}
