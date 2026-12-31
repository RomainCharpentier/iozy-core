package com.iozycore.core.application.auth;

import com.iozycore.core.domain.user.AccountMail;
import com.iozycore.core.domain.user.AppUser;
import com.iozycore.core.domain.user.PendingSignupRepository;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** Anyone may sign up, once their address is confirmed - and nothing opens by itself. */
class OpenSignupTest {

    private static final String SITE = "https://iozy.example";

    private record Sent(String to, String text) {
        String token() {
            return text.replaceAll("(?s).*#(\\S+).*", "$1");
        }
    }

    private static class Mailbox implements AccountMail {
        final List<Sent> sent = new ArrayList<>();
        boolean configured = true;

        @Override
        public boolean configured() {
            return configured;
        }

        @Override
        public void send(String to, String subject, String text) {
            sent.add(new Sent(to, text));
        }
    }

    private static class Waiting implements PendingSignupRepository {
        final Map<String, PendingSignup> byHash = new HashMap<>();

        @Override
        public void add(String tokenHash, PendingSignup signup, Instant expiresAt, Instant now) {
            byHash.put(tokenHash, signup);
        }

        @Override
        public Optional<PendingSignup> consume(String tokenHash, Instant now) {
            return Optional.ofNullable(byHash.remove(tokenHash));
        }
    }

    private final AuthServiceTest.ComptesEnMemoire users = new AuthServiceTest.ComptesEnMemoire();
    private final Mailbox mailbox = new Mailbox();
    private final Waiting waiting = new Waiting();

    private OpenSignup signup(boolean withoutEmail) {
        AuthService accounts = new AuthService(users, null, AuthServiceTest.ENCODEUR, "");
        users.save(AppUser.premier("first@example.com", "hash", "First"));
        return new OpenSignup(accounts, users, waiting, mailbox, null, withoutEmail, "http://localhost:8081, " + SITE,
                Clock.systemUTC());
    }

    @Test
    void the_account_exists_only_once_its_link_is_opened() {
        OpenSignup signup = signup(false);
        assertThat(signup.signUp(" Ana@Example.com", "un-mot-de-passe", "ana", null, SITE)).isEmpty();
        assertThat(users.findByEmail("ana@example.com")).isEmpty();

        Sent mail = mailbox.sent.getFirst();
        assertThat(mail.to()).isEqualTo("ana@example.com");
        assertThat(mail.text()).contains(SITE + "/confirm-email#");
        assertThat(waiting.byHash).doesNotContainKey(mail.token());

        AppUser account = signup.confirm(mail.token());
        assertThat(account.admin()).isFalse();
        assertThat(users.findByEmail("ana@example.com")).contains(account);
        assertThatThrownBy(() -> signup.confirm(mail.token())).isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void a_known_address_is_told_to_its_owner_only() {
        OpenSignup signup = signup(false);
        assertThat(signup.signUp("first@example.com", "un-mot-de-passe", "ana", null, SITE)).isEmpty();
        assertThat(mailbox.sent.getFirst().text()).contains("déjà un").doesNotContain("#");
        assertThat(waiting.byHash).isEmpty();
    }

    @Test
    void the_link_never_leads_to_a_site_the_request_made_up() {
        signup(false).signUp("ana@example.com", "un-mot-de-passe", "ana", null, "https://evil.example");
        assertThat(mailbox.sent.getFirst().text()).contains("http://localhost:8081/confirm-email#").doesNotContain("evil");
    }

    @Test
    void a_pseudo_taken_meanwhile_opens_nothing() {
        OpenSignup signup = signup(false);
        signup.signUp("ana@example.com", "un-mot-de-passe", "ana", null, SITE);
        users.save(AppUser.nouveau("other@example.com", "hash", "Ana"));
        assertThatThrownBy(() -> signup.confirm(mailbox.sent.getFirst().token()))
                .isInstanceOf(AuthService.CreationRefusee.class).hasMessageContaining("pseudo");
        assertThat(users.findByEmail("ana@example.com")).isEmpty();
    }

    @Test
    void a_local_machine_opens_the_account_at_once() {
        mailbox.configured = false;
        OpenSignup signup = signup(true);
        assertThat(signup.signUp("ana@example.com", "un-mot-de-passe", "ana", null, SITE)).isPresent();
        assertThat(mailbox.sent).isEmpty();
        assertThatThrownBy(() -> signup.signUp("ana@example.com", "un-mot-de-passe", "bob", null, SITE))
                .isInstanceOf(AuthService.CreationRefusee.class);
    }

    @Test
    void without_any_setting_the_door_stays_closed() {
        mailbox.configured = false;
        OpenSignup signup = signup(false);
        assertThat(signup.isOpen()).isFalse();
        assertThatThrownBy(() -> signup.signUp("ana@example.com", "un-mot-de-passe", "ana", null, SITE))
                .isInstanceOf(AuthService.CreationInterdite.class);
    }
}
