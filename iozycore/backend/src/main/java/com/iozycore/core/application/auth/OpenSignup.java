package com.iozycore.core.application.auth;

import com.iozycore.core.domain.user.AccountMail;
import com.iozycore.core.domain.user.AppUser;
import com.iozycore.core.domain.user.AppUserRepository;
import com.iozycore.core.domain.user.PendingSignupRepository;
import com.iozycore.core.domain.user.PendingSignupRepository.PendingSignup;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Arrays;
import java.util.List;
import java.util.Optional;

/**
 * Sign-up without an invitation (2026-12-31): anyone, once their address is
 * confirmed.
 *
 * <p>Two settings open it, and none of them is on by default: a mail server,
 * or {@code auth.signup-without-email} for a machine nobody else reaches.
 * Without either, an account still needs an invitation (see {@link AuthService}).
 *
 * <p>No account exists before the link is opened: there is no half account to
 * refuse at sign-in, nor to clean up.
 */
@Service
public class OpenSignup {

    static final Duration LINK_VALIDITY = Duration.ofHours(24);

    private final AuthService accounts;
    private final AppUserRepository users;
    private final PendingSignupRepository pending;
    private final AccountMail mail;
    private final FriendInvitations friends;
    private final boolean withoutEmail;
    private final List<String> sites;
    private final Clock clock;

    @Autowired
    public OpenSignup(AuthService accounts, AppUserRepository users, PendingSignupRepository pending, AccountMail mail,
                      FriendInvitations friends, @Value("${auth.signup-without-email:false}") boolean withoutEmail,
                      @Value("${web.allowed-origins}") String allowedOrigins) {
        this(accounts, users, pending, mail, friends, withoutEmail, allowedOrigins, Clock.systemUTC());
    }

    OpenSignup(AuthService accounts, AppUserRepository users, PendingSignupRepository pending, AccountMail mail,
               FriendInvitations friends, boolean withoutEmail, String allowedOrigins, Clock clock) {
        this.accounts = accounts;
        this.users = users;
        this.pending = pending;
        this.mail = mail;
        this.friends = friends;
        this.withoutEmail = withoutEmail;
        this.sites = Arrays.stream(allowedOrigins.split(",")).map(String::strip).filter(s -> !s.isEmpty()).toList();
        this.clock = clock;
    }

    public boolean isOpen() {
        return withoutEmail || mail.configured();
    }

    /**
     * The account, or empty when a link was sent to confirm the address. An
     * address that has an account gets the same answer, and a message that
     * says so: only its owner learns it.
     *
     * @param friendToken the friend link they came with, or null
     * @param origin the site the request comes from; only a known one goes into the link
     */
    public Optional<AppUser> signUp(String email, String password, String pseudo, String friendToken, String origin) {
        if (!isOpen()) {
            throw new AuthService.CreationInterdite("La création de compte est fermée sur cette instance.");
        }
        PendingSignup asked = accounts.prepare(email, password, pseudo,
                friendToken == null ? null : FriendInvitations.hash(friendToken));
        if (withoutEmail) {
            return Optional.of(open(asked));
        }
        String site = sites.contains(origin) ? origin : sites.getFirst();
        if (users.findByEmail(asked.email()).isPresent()) {
            mail.send(asked.email(), "Tu as déjà un compte IozyCore", """
                    Bonjour,

                    Quelqu'un a demandé un compte IozyCore avec ton adresse. Tu en as déjà un :
                    %s

                    Si ce n'est pas toi, ignore ce message.
                    """.formatted(site));
            return Optional.empty();
        }
        String token = AuthService.newToken();
        Instant now = clock.instant();
        pending.add(AuthService.hashOf(token), asked, now.plus(LINK_VALIDITY), now);
        // The secret is after "#", which a browser never sends: it stays out of the logs.
        mail.send(asked.email(), "Confirme ton adresse IozyCore", """
                Bonjour %s,

                Ouvre ce lien pour créer ton compte IozyCore :
                %s/confirm-email#%s

                Il est valable 24 heures. Si tu n'as rien demandé, ignore ce message.
                """.formatted(asked.pseudo(), site, token));
        return Optional.empty();
    }

    /** Opens the account of a link. A refusal (pseudo taken meanwhile) leaves the link as it was. */
    @Transactional
    public AppUser confirm(String token) {
        PendingSignup asked = pending.consume(AuthService.hashOf(token == null ? "" : token), clock.instant())
                .orElseThrow(() -> new IllegalArgumentException("Ce lien n'est plus valable : crée ton compte à nouveau."));
        return open(asked);
    }

    private AppUser open(PendingSignup asked) {
        AppUser account = accounts.open(asked);
        if (asked.friendInvitation() != null) {
            friends.use(asked.friendInvitation(), account.id());
        }
        return account;
    }
}
