package com.iozycore.core.application.admin;

import com.iozycore.core.application.admin.InstanceHealthReader.InstanceHealth;
import com.iozycore.core.application.admin.InstanceHealthReader.Source;
import com.iozycore.core.application.insights.ReleaseRefreshService;
import com.iozycore.core.domain.insights.ReleaseRefreshRunRepository;
import com.iozycore.core.domain.user.AppUserRepository;
import com.iozycore.core.metadata.CategorySources;
import com.iozycore.core.metadata.CategorySources.Problem;
import com.iozycore.core.metadata.CoverImageReader;
import com.iozycore.core.metadata.CoverImageStore;
import com.iozycore.core.metadata.MetadataSource;
import com.iozycore.core.testing.GeminiClients;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.lang.reflect.Proxy;
import java.nio.file.Path;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

/** One line that cannot be read must not take the others with it. */
class InstanceHealthReaderTest {

    private static final MetadataSource OPEN = new MetadataSource("MANGA", "OPEN", "Open");
    private static final MetadataSource CLOSED = new MetadataSource("MANGA", "CLOSED", "Closed");

    @TempDir
    Path folder;

    /** A repository whose every call fails, like a database that is down. */
    private static <T> T failing(Class<T> port) {
        return port.cast(Proxy.newProxyInstance(port.getClassLoader(), new Class<?>[]{port}, (proxy, method, args) -> {
            throw new IllegalStateException("down");
        }));
    }

    private InstanceHealth read(CategorySources universe) {
        ReleaseRefreshService releases = new ReleaseRefreshService(List.of(), failing(ReleaseRefreshRunRepository.class),
                true, "0 30 4 * * *", "Europe/Paris", 24, 6, 30);
        CoverImageStore covers = new CoverImageStore(new CoverImageReader(), folder.toString(), 500);
        return new InstanceHealthReader("1.2.3", releases, failing(AppUserRepository.class), covers,
                List.of(universe), GeminiClients.withoutKey()).read();
    }

    @Test
    void a_line_that_fails_leaves_the_others_readable() {
        InstanceHealth health = read(() -> List.of(OPEN));

        assertThat(health.releases()).isNull();
        assertThat(health.accounts()).isNull();
        assertThat(health.version()).isEqualTo("1.2.3");
        assertThat(health.covers().bytes()).isZero();
        assertThat(health.sources()).containsExactly(new Source("Open", null), new Source("Gemini", Problem.KEY_MISSING));
    }

    @Test
    void a_source_left_out_for_lack_of_a_key_is_still_named() {
        InstanceHealth health = read(new CategorySources() {
            @Override
            public List<MetadataSource> sources() {
                return List.of(OPEN);
            }

            @Override
            public Map<MetadataSource, Problem> problems() {
                return Map.of(CLOSED, Problem.KEY_MISSING);
            }
        });

        assertThat(health.sources()).contains(new Source("Open", null), new Source("Closed", Problem.KEY_MISSING));
    }
}
