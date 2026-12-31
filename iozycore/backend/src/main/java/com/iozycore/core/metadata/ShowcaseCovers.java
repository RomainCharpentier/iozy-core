package com.iozycore.core.metadata;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import javax.imageio.IIOImage;
import javax.imageio.ImageIO;
import javax.imageio.ImageWriteParam;
import javax.imageio.ImageWriter;
import javax.imageio.stream.ImageOutputStream;
import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.Image;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.net.URI;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;

/**
 * The covers behind the door: a CLOSED list of well-known works, the same on
 * every instance. It says nothing of the catalog of this one, nor of anyone's
 * collection - the door is read by strangers.
 * <p>
 * Prepared in the background and kept in memory: a visitor only ever reads what
 * is ready. Nobody without an account can make this server call another one, and
 * a slow host never holds the connections the sign-in form needs. A cover that
 * is not ready is drawn by the page.
 * <p>
 * Made small here: the originals weigh up to 1.2 MB each.
 */
@Component
@Slf4j
public class ShowcaseCovers {

    static final int WIDTH = 200;
    /** Seen behind a veil: the whole list stays under 300 KB. */
    private static final float QUALITY = 0.42f;

    private static final String ANILIST = "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/";
    private static final String MAL = "https://cdn.myanimelist.net/images/manga/";
    private static final String IGDB = "https://images.igdb.com/igdb/image/upload/t_cover_big/";
    private static final String BGG = "https://cf.geekdo-images.com/";

    /** The keys are the ones of the page (web/src/pages/auth/showcase.ts). */
    static final Map<String, String> ADDRESSES = Map.ofEntries(
            Map.entry("berserk", ANILIST + "bx30002-Cul4OeN7bYtn.jpg"),
            Map.entry("blue-period", ANILIST + "bx107237-tyQXghsKmE0t.jpg"),
            Map.entry("dandadan", ANILIST + "bx132029-prGF4gePdSKv.jpg"),
            Map.entry("kingdom", ANILIST + "nx46765-KPXir4sRqJBW.png"),
            Map.entry("monster", ANILIST + "bx30001-Knby7l1jevE7.jpg"),
            Map.entry("pluto", ANILIST + "bx30745-kueBpwriQkvZ.jpg"),
            Map.entry("vinland-saga", ANILIST + "bx30642-0mjRDkf4THpo.jpg"),
            Map.entry("chainsaw-man", MAL + "3/216464l.jpg"),
            Map.entry("death-note", MAL + "1/258245l.jpg"),
            Map.entry("frieren", MAL + "3/232121l.jpg"),
            Map.entry("fullmetal-alchemist", MAL + "3/243675l.jpg"),
            Map.entry("jujutsu-kaisen", MAL + "3/210341l.jpg"),
            Map.entry("naruto", MAL + "3/249658l.jpg"),
            Map.entry("one-punch-man", MAL + "3/80661l.jpg"),
            Map.entry("spy-x-family", MAL + "3/219741l.jpg"),
            Map.entry("celeste", IGDB + "cob9dh.jpg"),
            Map.entry("dead-cells", IGDB + "coa3hi.jpg"),
            Map.entry("elden-ring", IGDB + "co4jni.jpg"),
            Map.entry("hades", IGDB + "cob9kr.jpg"),
            Map.entry("hollow-knight", IGDB + "cobfzp.jpg"),
            Map.entry("super-mario-odyssey", IGDB + "co1mxf.jpg"),
            Map.entry("the-witcher-3", IGDB + "coaarl.jpg"),
            Map.entry("zelda", IGDB + "co3p2d.jpg"),
            Map.entry("7-wonders", BGG + "35h9Za_JvMMMtx_92kT0Jg__original/img/jt70jJDZ1y1FWJs4ZQf5FI8APVY=/0x0/filters:format(jpeg)/pic7149798.jpg"),
            Map.entry("azul", BGG + "aPSHJO0d0XOpQR5X-wJonw__original/img/AkbtYVc6xXJF3c9EUrakklcclKw=/0x0/filters:format(png)/pic6973671.png"),
            Map.entry("cascadia", BGG + "MjeJZfulbsM1DSV3DrGJYA__original/img/B374C04Eip7fmQBGJzgiOTp-jyQ=/0x0/filters:format(jpeg)/pic5100691.jpg"),
            Map.entry("catan", BGG + "0XODRpReiZBFUffEcqT5-Q__original/img/oRc0AomWA9ZtFqQDZiZbIyKE1j0=/0x0/filters:format(png)/pic9156909.png"),
            Map.entry("terraforming-mars", BGG + "wg9oOLcsKvDesSUdZQ4rxw__original/img/thIqWDnH9utKuoKVEUqveDixprI=/0x0/filters:format(jpeg)/pic3536616.jpg"),
            Map.entry("ticket-to-ride", BGG + "kdWYkW-7AqG63HhqPL6ekA__original/img/rWF8r4JXXCQQ7QhiWHhmT-rQ3Pc=/0x0/filters:format(jpeg)/pic8937637.jpg"),
            Map.entry("wingspan", BGG + "yLZJCVLlIx4c7eJEWUNJ7w__original/img/cI782Zis9cT66j2MjSHKJGnFPNw=/0x0/filters:format(jpeg)/pic4458123.jpg"));

    private final CoverImageStore store;
    private final boolean enabled;
    private final Map<String, byte[]> ready = new ConcurrentHashMap<>();

    public ShowcaseCovers(CoverImageStore store, @Value("${iozycore.showcase.enabled:true}") boolean enabled) {
        this.store = store;
        this.enabled = enabled;
    }

    /** At startup, then every hour for the ones that failed. */
    @Scheduled(initialDelayString = "${iozycore.showcase.initial-delay-ms:1000}",
               fixedDelayString = "${iozycore.showcase.every-ms:3600000}")
    public void scheduled() {
        if (enabled) {
            prepare();
        }
    }

    void prepare() {
        List<String> failed = new ArrayList<>();
        ADDRESSES.forEach((key, address) -> {
            if (ready.containsKey(key)) {
                return;
            }
            try {
                CoverImageReader.allowedCoverUri(address).flatMap(store::get)
                        .map(image -> small(image.bytes()))
                        .ifPresentOrElse(jpeg -> ready.put(key, jpeg), () -> failed.add(key));
            } catch (RuntimeException e) {
                failed.add(key);
            }
        });
        if (!failed.isEmpty()) {
            log.warn("Covers of the door not ready, drawn instead: {}", failed);
        }
    }

    /** The keys that have a cover right now, always in the same order. */
    public List<String> keys() {
        return ready.keySet().stream().sorted().toList();
    }

    /** A JPEG, or empty: not in the list, or not ready. */
    public Optional<byte[]> get(String key) {
        return Optional.ofNullable(ready.get(key));
    }

    private static byte[] small(byte[] original) {
        try {
            BufferedImage source = ImageIO.read(new ByteArrayInputStream(original));
            if (source == null) {
                throw new IllegalArgumentException("Not an image this server reads");
            }
            int height = Math.max(1, Math.round((float) WIDTH * source.getHeight() / source.getWidth()));
            BufferedImage target = new BufferedImage(WIDTH, height, BufferedImage.TYPE_INT_RGB);
            Graphics2D g = target.createGraphics();
            // Area averaging: a plain resize skips pixels at a seventh of the size.
            g.drawImage(source.getScaledInstance(WIDTH, height, Image.SCALE_AREA_AVERAGING), 0, 0, Color.WHITE, null);
            g.dispose();
            return jpeg(target);
        } catch (IOException e) {
            throw new IllegalArgumentException("Cover not readable", e);
        }
    }

    private static byte[] jpeg(BufferedImage image) throws IOException {
        ImageWriter writer = ImageIO.getImageWritersByFormatName("jpeg").next();
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        try (ImageOutputStream output = ImageIO.createImageOutputStream(out)) {
            writer.setOutput(output);
            ImageWriteParam param = writer.getDefaultWriteParam();
            param.setCompressionMode(ImageWriteParam.MODE_EXPLICIT);
            param.setCompressionQuality(QUALITY);
            writer.write(null, new IIOImage(image, null, null), param);
        } finally {
            writer.dispose();
        }
        return out.toByteArray();
    }
}
