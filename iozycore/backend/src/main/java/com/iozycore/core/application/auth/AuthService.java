package com.iozycore.core.application.auth;

import com.iozycore.core.application.NotFoundException;
import com.iozycore.core.domain.user.AppUser;
import com.iozycore.core.domain.user.AppUserRepository;
import com.iozycore.core.domain.user.InvitationRepository;
import com.iozycore.core.domain.user.PendingSignupRepository.PendingSignup;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.regex.Pattern;

/**
 * Create an account - and decide who has the right to create one.
 *
 * <h2>The first account is not like the others</h2>
 * As long as no account exists, creation is <b>open</b>: someone has to be
 * able to enter first, and a freshly deployed instance
 * has nothing to protect. This first account <b>takes over</b> the id of the
 * default owner: the collection already entered becomes its own, without
 * a single row moving (see {@link AppUser#premier}).
 *
 * <h2>Then, by invitation, or with a confirmed address</h2>
 * Sign-up without an invitation is in {@link OpenSignup}. Here is the other way in.
 * A free sign-up on an application exposed to the Internet is a database
 * open to anyone. The following accounts therefore need an invitation
 * code, defined by the operator of the instance
 * ({@code IOZYCORE_INVITE_CODE}). <b>If not defined, creation is closed</b>:
 * the absence of configuration must never open a door - it closes it.
 * An administrator can still open it for one person, with a single-use link.
 *
 * <h2>The pseudo is checked HERE, not only in the database</h2>
 * The unique index of V27 guarantees that no duplicate is written; it does not
 * guarantee that it is explained. An index violation comes up as a 500, with a
 * message that talks about a constraint to someone who just wanted to choose a
 * name. The prior check exists for the SENTENCE, the index for
 * certainty - two distinct needs, and neither replaces the other.
 */
@Slf4j
@Service
public class AuthService {

    /**
     * Ten characters, not eight. It is the only secret in front of a whole
     * collection, and there is no second factor behind it: the lower
     * bound might as well not be that of a safe opened with a blowtorch.
     */
    static final int LONGUEUR_MINIMALE_MOT_DE_PASSE = 10;

    static final Duration RESET_LINK_VALIDITY = Duration.ofHours(1);

    static final Duration INVITATION_VALIDITY = Duration.ofDays(7);

    private static final SecureRandom RANDOM = new SecureRandom();

    /**
     * Deliberately permissive: an e-mail address is not validated by a
     * regular expression (the real grammar takes several pages), and
     * the only check that matters - "do you read it?" -
     * would require sending a message to it. So we refuse what is
     * obviously not an address, without claiming to validate the others.
     */
    private static final Pattern FORME_D_ADRESSE = Pattern.compile("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$");

    private final AppUserRepository comptes;
    private final InvitationRepository invitations;
    private final PasswordEncoder encodeur;
    private final String codeInvitation;
    private final Clock clock;

    private record ResetLink(UUID accountId, UUID administratorId, Instant expiresAt) {
    }

    /** shortcut: kept in memory, a restart cancels the waiting links; a table when an hour becomes days. */
    private final Map<String, ResetLink> resetLinks = new ConcurrentHashMap<>();

    @Autowired
    public AuthService(AppUserRepository comptes, InvitationRepository invitations, PasswordEncoder encodeur,
                       @Value("${auth.invite-code:}") String codeInvitation) {
        this(comptes, invitations, encodeur, codeInvitation, Clock.systemUTC());
    }

    AuthService(AppUserRepository comptes, InvitationRepository invitations, PasswordEncoder encodeur,
                String codeInvitation, Clock clock) {
        this.clock = clock;
        this.invitations = invitations;
        this.comptes = comptes;
        this.encodeur = encodeur;
        this.codeInvitation = codeInvitation == null ? "" : codeInvitation.trim();
    }

    /** True as long as nobody has created an account: the client then offers "create the first account". */
    public boolean aucunCompte() {
        return comptes.isEmpty();
    }

    /** True if one more account can be created - first account, or invitation code configured. */
    public boolean creationOuverte() {
        return aucunCompte() || !codeInvitation.isEmpty();
    }

    /**
     * Creates an account. The code is the one of the instance, or the secret
     * of an invitation link. The link is used up last, in the transaction of
     * the account: a refusal (address or pseudo taken) leaves it usable.
     */
    @Transactional
    public AppUser creer(String email, String motDePasse, String pseudo, String codeFourni) {
        String adresse = requireEmail(email);
        requireStrongEnough(motDePasse);
        String nom = requirePseudo(pseudo);

        String invitation = null;
        boolean premier = comptes.isEmpty();
        if (!premier) {
            String given = codeFourni == null ? "" : codeFourni.trim();
            if (codeInvitation.isEmpty() && given.isEmpty()) {
                throw new CreationInterdite("La création de compte est fermée sur cette instance.");
            }
            boolean instanceCode = !codeInvitation.isEmpty() && codeInvitation.equals(given);
            if (!instanceCode) {
                invitation = hashOf(given);
                if (!invitations.isWaiting(invitation, clock.instant())) {
                    throw new InvalidInviteCode();
                }
            }
        }

        requireFreeEmail(adresse);
        requireFreePseudo(nom);

        // Asked again: two people may open the same link at once.
        if (invitation != null && !invitations.consume(invitation, clock.instant())) {
            throw new InvalidInviteCode();
        }

        String hache = encodeur.encode(motDePasse);
        AppUser compte = premier
                ? AppUser.premier(adresse, hache, nom)
                : AppUser.nouveau(adresse, hache, nom);
        return comptes.save(compte);
    }

    /** The rules of the form, and a free pseudo. Says nothing of the address: see {@link OpenSignup}. */
    PendingSignup prepare(String email, String password, String pseudo, String friendInvitation) {
        String address = requireEmail(email);
        requireStrongEnough(password);
        String name = requirePseudo(pseudo);
        requireFreePseudo(name);
        return new PendingSignup(address, encodeur.encode(password), name, friendInvitation);
    }

    /** Never the first account: that one needs neither an invitation nor a confirmation. */
    AppUser open(PendingSignup asked) {
        requireFreeEmail(asked.email());
        requireFreePseudo(asked.pseudo());
        return comptes.save(AppUser.nouveau(asked.email(), asked.passwordHash(), asked.pseudo()));
    }

    private void requireFreeEmail(String address) {
        if (comptes.findByEmail(address).isPresent()) {
            throw new CreationRefusee("Un compte existe déjà avec cette adresse.");
        }
    }

    private void requireFreePseudo(String pseudo) {
        if (comptes.findByPseudo(pseudo).isPresent()) {
            throw new CreationRefusee("Ce pseudo est déjà pris.");
        }
    }

    private static String requirePseudo(String pseudo) {
        String name = pseudo == null ? "" : pseudo.trim();
        if (!AppUser.estUnPseudoValide(name)) {
            throw new CreationRefusee(AppUser.PSEUDO_RULE);
        }
        return name;
    }

    private static String requireEmail(String email) {
        String address = AppUser.normaliserEmail(email);
        // 320: the size of the column.
        if (address.length() > 320 || !FORME_D_ADRESSE.matcher(address).matches()) {
            throw new CreationRefusee("Cette adresse e-mail n'a pas une forme valide.");
        }
        return address;
    }

    private static void requireStrongEnough(String password) {
        if (password == null || password.length() < LONGUEUR_MINIMALE_MOT_DE_PASSE) {
            throw new CreationRefusee(
                    "Le mot de passe doit faire au moins " + LONGUEUR_MINIMALE_MOT_DE_PASSE + " caractères.");
        }
        // BCrypt refuses more, with a message in English.
        if (password.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new CreationRefusee("Ce mot de passe est trop long : 72 caractères au plus, moins avec des accents.");
        }
    }

    /** What an administrator hands over: whoever opens it can create one account. */
    public record Invitation(String token, Instant expiresAt) {
    }

    /** An invitation for one person: used once, for a week. The secret is shown here and kept nowhere. */
    @Transactional
    public Invitation invite(UUID administratorId) {
        Instant now = clock.instant();
        Invitation invitation = new Invitation(newToken(), now.plus(INVITATION_VALIDITY));
        invitations.add(hashOf(invitation.token()), administratorId, invitation.expiresAt(), now);
        log.info("Administrator {} created an invitation link", administratorId);
        return invitation;
    }

    static String newToken() {
        // 128 bits: out of reach of a guess, and a link short enough to send.
        byte[] secret = new byte[16];
        RANDOM.nextBytes(secret);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(secret);
    }

    static String hashOf(String token) {
        try {
            return HexFormat.of().formatHex(
                    MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            // Every Java runtime ships SHA-256.
            throw new IllegalStateException(e);
        }
    }

    // ------------------------------------------------------------ The password

    /**
     * Changes a password, for someone who knows the current one: an open
     * session on a borrowed device is not enough. Every other session of the
     * account closes, because it holds the old hash (see SecurityConfig).
     *
     * @throws WrongPassword the current password is not this one
     */
    public AppUser changePassword(UUID accountId, String current, String next) {
        requireCurrentPassword(accountId, current);
        return savePassword(account(accountId), next);
    }

    /** @throws WrongPassword the password given is not the one of this account */
    public void requireCurrentPassword(UUID accountId, String current) {
        if (current == null || !encodeur.matches(current, account(accountId).passwordHash())) {
            throw new WrongPassword();
        }
    }

    /**
     * Changes the address that signs in. The sessions stay open: they hold the
     * id of the account, not its address.
     *
     * @throws WrongPassword the current password is not this one
     */
    public void changeEmail(UUID accountId, String current, String email) {
        requireCurrentPassword(accountId, current);
        String address = requireEmail(email);
        if (comptes.findByEmail(address).filter(other -> !other.id().equals(accountId)).isPresent()) {
            throw new CreationRefusee("Un compte existe déjà avec cette adresse.");
        }
        comptes.save(account(accountId).withEmail(address));
    }

    /** What an administrator hands over: whoever opens it chooses the password of the account. */
    public record PasswordReset(String token, Instant expiresAt) {
    }

    /**
     * A link for someone who forgot their password: once, for an hour. There is
     * no mail server, so the administrator passes it on. A new link cancels the
     * previous one.
     */
    public PasswordReset createResetLink(UUID accountId, UUID administratorId) {
        if (accountId.equals(administratorId)) {
            throw new IllegalStateException("Change ton propre mot de passe depuis tes réglages.");
        }
        account(accountId);
        Instant now = clock.instant();
        resetLinks.values().removeIf(link -> link.accountId().equals(accountId) || !now.isBefore(link.expiresAt()));
        PasswordReset reset = new PasswordReset(newToken(), now.plus(RESET_LINK_VALIDITY));
        resetLinks.put(reset.token(), new ResetLink(accountId, administratorId, reset.expiresAt()));
        log.info("Administrator {} created a password reset link for account {}", administratorId, accountId);
        return reset;
    }

    /** Uses a link. A password refused for its length does not use it up; it dies with the role of its author. */
    public AppUser resetPassword(String token, String next) {
        requireStrongEnough(next);
        ResetLink link = token == null ? null : resetLinks.remove(token);
        if (link == null || !clock.instant().isBefore(link.expiresAt())
                || comptes.findById(link.administratorId()).filter(AppUser::admin).isEmpty()) {
            throw new IllegalArgumentException("Ce lien n'est plus valable : demandes-en un autre.");
        }
        return savePassword(account(link.accountId()), next);
    }

    private AppUser savePassword(AppUser account, String next) {
        requireStrongEnough(next);
        AppUser saved = comptes.save(account.withPasswordHash(encodeur.encode(next)));
        resetLinks.values().removeIf(link -> link.accountId().equals(account.id()));
        return saved;
    }

    private AppUser account(UUID id) {
        return comptes.findById(id).orElseThrow(() -> new NotFoundException("Ce compte n'existe pas ou plus."));
    }

    /** The current password given is wrong: a guess, so the caller counts it. */
    public static class WrongPassword extends IllegalArgumentException {
        public WrongPassword() {
            super("Ce n'est pas ton mot de passe actuel.");
        }
    }

    /** A badly formed request: the user can fix it (400). */
    public static class CreationRefusee extends IllegalArgumentException {
        public CreationRefusee(String message) {
            super(message);
        }
    }

    /** A well-formed request, but not allowed here (403). */
    public static class CreationInterdite extends RuntimeException {
        public CreationInterdite(String message) {
            super(message);
        }
    }

    /** A wrong invitation code: the only refusal that can be guessed, so the caller counts it. */
    public static class InvalidInviteCode extends CreationInterdite {
        public InvalidInviteCode() {
            super("Invitation invalide ou déjà utilisée.");
        }
    }
}
