package com.iozycore.core.infrastructure.mail;

import com.iozycore.core.domain.user.AccountMail;
import org.junit.jupiter.api.Test;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.InetAddress;
import java.net.ServerSocket;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.TimeUnit;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** A real SMTP exchange, with a mail server of a few lines. */
class SmtpAccountMailTest {

    /** Accepts one message, and gives every line it received. It offers no STARTTLS. */
    private static CompletableFuture<List<String>> receiveOne(ServerSocket server) {
        return CompletableFuture.supplyAsync(() -> {
            List<String> lines = new ArrayList<>();
            try (var socket = server.accept();
                 var in = new BufferedReader(new InputStreamReader(socket.getInputStream(), StandardCharsets.UTF_8))) {
                var out = socket.getOutputStream();
                out.write("220 test\r\n".getBytes());
                boolean data = false;
                for (String line = in.readLine(); line != null; line = in.readLine()) {
                    lines.add(line);
                    if (data && !line.equals(".")) {
                        continue;
                    }
                    data = line.equals("DATA");
                    out.write((data ? "354 go\r\n" : line.equals("QUIT") ? "221 bye\r\n" : "250 ok\r\n").getBytes());
                }
            } catch (java.io.IOException closed) {
                // The client left: what it said is what we check.
            }
            return lines;
        });
    }

    private static SmtpAccountMail mail(int port, boolean tls) {
        return new SmtpAccountMail("localhost", port, "", "", "iozy@example.com", tls);
    }

    @Test
    void sends_to_one_address() throws Exception {
        try (ServerSocket server = new ServerSocket(0, 1, InetAddress.getLoopbackAddress())) {
            var received = receiveOne(server);
            mail(server.getLocalPort(), false).send("ana@example.com", "Confirme", "https://site/confirm-email#abc");
            assertThat(received.get(10, TimeUnit.SECONDS))
                    .contains("MAIL FROM:<iozy@example.com>", "RCPT TO:<ana@example.com>", "https://site/confirm-email#abc");
        }
    }

    @Test
    void never_sends_in_clear_text_unless_told_to() throws Exception {
        try (ServerSocket server = new ServerSocket(0, 1, InetAddress.getLoopbackAddress())) {
            var received = receiveOne(server);
            assertThatThrownBy(() -> mail(server.getLocalPort(), true).send("ana@example.com", "Confirme", "secret"))
                    .isInstanceOf(AccountMail.NotSent.class);
            assertThat(received.get(10, TimeUnit.SECONDS)).noneMatch(line -> line.startsWith("RCPT"));
        }
    }

    @Test
    void refuses_two_addresses_in_one() {
        assertThatThrownBy(() -> mail(1, false).send("ana,bob@example.com", "Confirme", "secret"))
                .isInstanceOf(AccountMail.NotSent.class);
    }

    @Test
    void without_a_host_there_is_no_mail() {
        assertThat(new SmtpAccountMail("", 587, "", "", "iozy@example.com", true).configured()).isFalse();
        assertThat(new SmtpAccountMail("smtp.example.com", 587, "", "", "", true).configured()).isFalse();
        assertThat(new SmtpAccountMail("smtp.example.com", 587, "me@example.com", "x", "", true).configured()).isTrue();
    }
}
