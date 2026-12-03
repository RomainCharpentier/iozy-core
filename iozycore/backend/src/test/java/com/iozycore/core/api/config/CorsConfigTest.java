package com.iozycore.core.api.config;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;

/**
 * <b>WEB_ALLOWED_ORIGINS reads as people write it.</b>
 *
 * <p>A list written "https://a, https://b" kept a leading space on the second
 * origin. It never matched, and every write from that address got a 403.
 */
class CorsConfigTest {

    @Test
    void an_origin_written_after_a_comma_and_a_space_is_allowed() {
        CorsConfiguration cors = corsFor("http://localhost:5173, https://app.example.test ,");

        assertThat(cors.checkOrigin("https://app.example.test")).isEqualTo("https://app.example.test");
        assertThat(cors.getAllowedOrigins())
                .containsExactly("http://localhost:5173", "https://app.example.test");
    }

    private static CorsConfiguration corsFor(String csv) {
        CorsConfig config = new CorsConfig();
        ReflectionTestUtils.setField(config, "allowedOriginsCsv", csv);
        ReadableRegistry registry = new ReadableRegistry();
        config.addCorsMappings(registry);
        return registry.configurations().get("/api/**");
    }

    private static final class ReadableRegistry extends CorsRegistry {
        Map<String, CorsConfiguration> configurations() {
            return getCorsConfigurations();
        }
    }
}
