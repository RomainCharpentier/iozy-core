package com.iozycore.core.infrastructure.mail;

import com.iozycore.core.domain.user.AccountMail;
import jakarta.mail.MessagingException;
import jakarta.mail.internet.InternetAddress;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.javamail.JavaMailSenderImpl;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Component;

import java.nio.charset.StandardCharsets;
import java.util.Properties;

/**
 * Sends through the mail server of the operator. Its own settings, not
 * {@code spring.mail}: an empty host must mean "no mail", not a broken sender.
 */
@Component
@Slf4j
public class SmtpAccountMail implements AccountMail {

    private static final int IMPLICIT_TLS_PORT = 465;
    private static final String TIMEOUT_MILLIS = "8000";

    private final String from;
    private final JavaMailSenderImpl sender = new JavaMailSenderImpl();

    public SmtpAccountMail(@Value("${mail.host:}") String host, @Value("${mail.port:587}") int port,
                           @Value("${mail.username:}") String username, @Value("${mail.password:}") String password,
                           @Value("${mail.from:}") String from, @Value("${mail.tls:true}") boolean tls) {
        this.from = from.isBlank() ? username.strip() : from.strip();
        sender.setHost(host.strip());
        sender.setPort(port);
        sender.setDefaultEncoding(StandardCharsets.UTF_8.name());
        Properties smtp = sender.getJavaMailProperties();
        if (!username.isBlank()) {
            sender.setUsername(username.strip());
            sender.setPassword(password);
            smtp.setProperty("mail.smtp.auth", "true");
        }
        if (tls && port == IMPLICIT_TLS_PORT) {
            smtp.setProperty("mail.smtp.ssl.enable", "true");
        } else if (tls) {
            // Required, not only tried: the password must never leave in clear text.
            smtp.setProperty("mail.smtp.starttls.enable", "true");
            smtp.setProperty("mail.smtp.starttls.required", "true");
        }
        smtp.setProperty("mail.smtp.connectiontimeout", TIMEOUT_MILLIS);
        smtp.setProperty("mail.smtp.timeout", TIMEOUT_MILLIS);
        smtp.setProperty("mail.smtp.writetimeout", TIMEOUT_MILLIS);
        if (!sender.getHost().isEmpty() && this.from.isEmpty()) {
            log.warn("SMTP_HOST is set without MAIL_FROM nor SMTP_USERNAME: no e-mail can be sent");
        }
    }

    @Override
    public boolean configured() {
        return !sender.getHost().isEmpty() && !from.isEmpty();
    }

    @Override
    public void send(String to, String subject, String text) {
        try {
            var message = sender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, StandardCharsets.UTF_8.name());
            helper.setFrom(from);
            // Strict, and one address: "a,b@example.com" must not become two recipients.
            helper.setTo(new InternetAddress(to, true));
            helper.setSubject(subject);
            helper.setText(text);
            sender.send(message);
        } catch (MessagingException | MailException failure) {
            log.warn("An account e-mail could not be sent: {}", failure.getClass().getSimpleName());
            throw new NotSent(failure);
        }
    }
}
