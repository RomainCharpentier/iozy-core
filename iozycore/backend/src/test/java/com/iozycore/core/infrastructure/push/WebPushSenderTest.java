package com.iozycore.core.infrastructure.push;

import org.junit.jupiter.api.Test;

import java.nio.charset.StandardCharsets;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.Signature;
import java.security.interfaces.ECPublicKey;
import java.security.spec.ECGenParameterSpec;
import java.time.Instant;
import java.util.Base64;

import static org.assertj.core.api.Assertions.assertThat;

class WebPushSenderTest {

    @Test
    void calls_the_known_push_services_only() {
        WebPushSender sender = new WebPushSender(null);
        assertThat(sender.accepts("https://updates.push.services.mozilla.com/wpush/v2/abc")).isTrue();
        assertThat(sender.accepts("https://fcm.googleapis.com/fcm/send/abc")).isTrue();
        assertThat(sender.accepts("https://web.push.apple.com/abc")).isTrue();
        for (String refused : new String[]{"http://fcm.googleapis.com/x", "https://fcm.googleapis.com.example.test/x",
                "https://localhost/x", "https://fcm.googleapis.com:8443/x", "https://a@fcm.googleapis.com/x", "nope", "https:///x y"}) {
            assertThat(sender.accepts(refused)).as(refused).isFalse();
        }
    }

    @Test
    void signs_a_token_that_the_public_key_verifies() throws Exception {
        KeyPairGenerator generator = KeyPairGenerator.getInstance("EC");
        generator.initialize(new ECGenParameterSpec("secp256r1"));
        // Several pairs: a coordinate shorter than 32 bytes is one in 128.
        for (int i = 0; i < 300; i++) {
            assertThat(Base64.getUrlDecoder().decode(WebPushSender.raw((ECPublicKey) generator.generateKeyPair().getPublic())))
                    .hasSize(65).startsWith(4);
        }
        KeyPair pair = generator.generateKeyPair();

        String[] token = WebPushSender.token("https://push.test", Base64.getEncoder().encodeToString(pair.getPrivate().getEncoded()),
                Instant.ofEpochSecond(1_000_000)).split("\\.");

        assertThat(new String(Base64.getUrlDecoder().decode(token[1]), StandardCharsets.UTF_8))
                .contains("\"aud\":\"https://push.test\"").contains("\"exp\":1043200");
        Signature check = Signature.getInstance("SHA256withECDSAinP1363Format");
        check.initVerify(pair.getPublic());
        check.update((token[0] + "." + token[1]).getBytes(StandardCharsets.US_ASCII));
        assertThat(check.verify(Base64.getUrlDecoder().decode(token[2]))).isTrue();
    }
}
