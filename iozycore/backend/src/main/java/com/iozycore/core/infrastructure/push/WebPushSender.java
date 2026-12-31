package com.iozycore.core.infrastructure.push;

import com.iozycore.core.domain.reminder.PushSender;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import java.math.BigInteger;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.KeyFactory;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.Signature;
import java.security.interfaces.ECPublicKey;
import java.security.spec.ECGenParameterSpec;
import java.security.spec.PKCS8EncodedKeySpec;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.List;

/** Web Push (RFC 8030) with a VAPID signature (RFC 8292), without a payload: nothing to encrypt, no library. */
@Component
@RequiredArgsConstructor
@Slf4j
public class WebPushSender implements PushSender {

    private static final List<String> HOSTS = List.of("fcm.googleapis.com", "jmt17.google.com", "web.push.apple.com");
    private static final List<String> HOST_SUFFIXES = List.of(".push.services.mozilla.com", ".notify.windows.com",
            ".push.apple.com");
    private static final Base64.Encoder URL = Base64.getUrlEncoder().withoutPadding();
    /** After this, a message not delivered (a phone switched off) is dropped: yesterday's release is no news. */
    private static final Duration KEPT = Duration.ofHours(12);

    private final JdbcTemplate jdbc;
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();

    private record Keys(String publicKey, String privateKey) {
    }

    @Override
    public String publicKey() {
        return keys().publicKey();
    }

    @Override
    public boolean accepts(String endpoint) {
        try {
            URI uri = URI.create(endpoint);
            String host = uri.getHost();
            return "https".equals(uri.getScheme()) && host != null && uri.getPort() == -1 && uri.getUserInfo() == null
                    && (HOSTS.contains(host) || HOST_SUFFIXES.stream().anyMatch(host::endsWith));
        } catch (IllegalArgumentException e) {
            return false;
        }
    }

    @Override
    public Outcome wake(String endpoint) {
        if (!accepts(endpoint)) {
            return Outcome.GONE;
        }
        try {
            URI uri = URI.create(endpoint);
            Keys keys = keys();
            int status = http.send(HttpRequest.newBuilder(uri)
                    .timeout(Duration.ofSeconds(15))
                    .header("TTL", String.valueOf(KEPT.toSeconds()))
                    .header("Authorization", "vapid t=" + token("https://" + uri.getHost(), keys.privateKey(), Instant.now())
                            + ", k=" + keys.publicKey())
                    .POST(HttpRequest.BodyPublishers.noBody())
                    .build(), HttpResponse.BodyHandlers.discarding()).statusCode();
            if (status == 404 || status == 410) {
                return Outcome.GONE;
            }
            if (status / 100 != 2) {
                log.warn("The push service {} answered {}", uri.getHost(), status);
                return Outcome.FAILED;
            }
            return Outcome.SENT;
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return Outcome.FAILED;
        } catch (Exception e) {
            log.warn("Push not sent: {}", e.getClass().getSimpleName());
            return Outcome.FAILED;
        }
    }

    static String token(String audience, String privateKey, Instant now) throws GeneralSecurityException {
        // The contact is mandatory at Apple; an installation has none to give.
        String signed = encode("{\"typ\":\"JWT\",\"alg\":\"ES256\"}") + "." + encode("{\"aud\":\"" + audience
                + "\",\"exp\":" + now.plus(KEPT).getEpochSecond() + ",\"sub\":\"mailto:noreply@example.com\"}");
        Signature signature = Signature.getInstance("SHA256withECDSAinP1363Format");
        signature.initSign(KeyFactory.getInstance("EC")
                .generatePrivate(new PKCS8EncodedKeySpec(Base64.getDecoder().decode(privateKey))));
        signature.update(signed.getBytes(StandardCharsets.US_ASCII));
        return signed + "." + URL.encodeToString(signature.sign());
    }

    private static String encode(String json) {
        return URL.encodeToString(json.getBytes(StandardCharsets.UTF_8));
    }

    /** The keys of this installation, drawn once: two calls at the same time keep the first pair. */
    private Keys keys() {
        return stored().stream().findFirst().orElseGet(() -> {
            try {
                KeyPairGenerator generator = KeyPairGenerator.getInstance("EC");
                generator.initialize(new ECGenParameterSpec("secp256r1"));
                KeyPair pair = generator.generateKeyPair();
                jdbc.update("INSERT INTO push_key (id, public_key, private_key) VALUES (1, ?, ?) ON CONFLICT DO NOTHING",
                        raw((ECPublicKey) pair.getPublic()), Base64.getEncoder().encodeToString(pair.getPrivate().getEncoded()));
                return stored().getFirst();
            } catch (GeneralSecurityException e) {
                throw new IllegalStateException("No key for the notifications", e);
            }
        });
    }

    private List<Keys> stored() {
        return jdbc.query("SELECT public_key, private_key FROM push_key",
                (row, n) -> new Keys(row.getString("public_key"), row.getString("private_key")));
    }

    /** The uncompressed point, as browsers want it: 4, then x and y on 32 bytes each. */
    static String raw(ECPublicKey key) {
        byte[] point = new byte[65];
        point[0] = 4;
        copy(key.getW().getAffineX(), point, 1);
        copy(key.getW().getAffineY(), point, 33);
        return URL.encodeToString(point);
    }

    private static void copy(BigInteger number, byte[] point, int from) {
        byte[] bytes = number.toByteArray();
        int length = Math.min(bytes.length, 32);
        System.arraycopy(bytes, bytes.length - length, point, from + 32 - length, length);
    }
}
