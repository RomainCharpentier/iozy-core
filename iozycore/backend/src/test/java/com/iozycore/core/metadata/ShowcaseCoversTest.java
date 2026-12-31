package com.iozycore.core.metadata;

import com.iozycore.core.metadata.CoverImageReader.CoverImage;
import com.iozycore.core.metadata.CoverImageReader.Fetch;
import com.iozycore.core.metadata.CoverImageReader.Found;
import com.iozycore.core.metadata.CoverImageReader.Missing;
import com.iozycore.core.metadata.CoverImageReader.Unreachable;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.net.URI;
import java.nio.file.Path;
import java.time.Clock;
import java.time.Duration;
import java.util.function.Function;

import static org.assertj.core.api.Assertions.assertThat;

/** Strangers read these covers: only what is ready leaves, small, and one bad host never empties the wall. */
class ShowcaseCoversTest {

    @TempDir
    Path folder;

    private ShowcaseCovers covers(Function<URI, Fetch> host) {
        return new ShowcaseCovers(
                new CoverImageStore(host, folder, Clock.systemUTC(), Duration.ZERO, Duration.ZERO, Long.MAX_VALUE), true);
    }

    private static CoverImage png(int width, int height) {
        try {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            ImageIO.write(new BufferedImage(width, height, BufferedImage.TYPE_INT_ARGB), "png", out);
            return new CoverImage("image/png", out.toByteArray());
        } catch (IOException e) {
            throw new IllegalStateException(e);
        }
    }

    @Test
    void every_address_is_on_a_known_cover_host() {
        assertThat(ShowcaseCovers.ADDRESSES.values())
                .allMatch(address -> CoverImageReader.allowedCoverUri(address).isPresent())
                // The JDK reads no webp: such a cover would never be ready.
                .noneMatch(address -> address.endsWith(".webp"));
    }

    @Test
    void a_cover_leaves_small_and_keeps_its_shape() throws IOException {
        ShowcaseCovers covers = covers(uri -> new Found(png(1000, 1500)));
        covers.prepare();

        BufferedImage served = ImageIO.read(new ByteArrayInputStream(covers.get("berserk").orElseThrow()));
        assertThat(served.getWidth()).isEqualTo(ShowcaseCovers.WIDTH);
        assertThat(served.getHeight()).isEqualTo(ShowcaseCovers.WIDTH * 3 / 2);
        assertThat(covers.keys()).hasSameSizeAs(ShowcaseCovers.ADDRESSES.keySet());
    }

    @Test
    void a_host_that_fails_or_lies_only_costs_its_own_covers() {
        ShowcaseCovers covers = covers(uri -> switch (uri.getHost()) {
            case "images.igdb.com" -> new Unreachable();
            case "s4.anilist.co" -> new Missing();
            case "cdn.myanimelist.net" -> new Found(new CoverImage("image/jpeg", new byte[]{1, 2, 3}));
            default -> new Found(png(300, 300));
        });
        covers.prepare();

        assertThat(covers.keys()).contains("azul", "catan").doesNotContain("celeste", "berserk", "naruto");
        assertThat(covers.get("celeste")).isEmpty();
    }

    @Test
    void a_cover_that_failed_is_asked_again_the_next_time() {
        boolean[] up = {false};
        ShowcaseCovers covers = covers(uri -> up[0] ? new Found(png(300, 300)) : new Unreachable());
        covers.prepare();
        assertThat(covers.keys()).isEmpty();

        up[0] = true;
        covers.prepare();
        assertThat(covers.keys()).contains("celeste");
    }
}
