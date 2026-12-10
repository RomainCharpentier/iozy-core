package com.iozycore.core.gemini;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Component;

import java.net.http.HttpClient;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.List;

/** The real transport: {@link GeminiRequests#send}, with its retries on 429/503 and its fallback model. */
@Component
public class HttpGeminiTransport implements GeminiTransport {

    private final HttpClient httpClient = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();
    private final ObjectMapper objectMapper = new ObjectMapper();

    @Override
    public Reply send(String apiKey, String model, String fallbackModel, String prompt,
                      List<GeminiRequests.InlineImage> images, String thinkingLevel, Duration timeout)
            throws Exception {
        HttpResponse<String> response = GeminiRequests.send(httpClient, objectMapper, apiKey, model, fallbackModel,
                prompt, images, thinkingLevel, timeout);
        return new Reply(response.statusCode(), response.body());
    }
}
