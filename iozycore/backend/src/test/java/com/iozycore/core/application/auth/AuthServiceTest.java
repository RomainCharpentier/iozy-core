package com.iozycore.core.application.auth;

import com.iozycore.core.domain.shared.DefaultOwner;
import com.iozycore.core.domain.user.AppUser;
import com.iozycore.core.domain.user.AppUserRepository;
import com.iozycore.core.domain.user.InvitationRepository;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.HashMap;
import java.util.Map;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/**
 * <b>Who may create an account, and what happens to the collection already
 * entered.</b>
 *
 * <h2>The two rules that decide everything</h2>
 * The <b>first</b> account is free - someone has to get in - and it
 * <b>takes over the default owner's identifier</b>: the ownerships,
 * wishes and rankings already in the database become theirs without a row
 * moving. The <b>next ones</b> need an invitation code, and <b>a missing
 * configured code closes the door</b> instead of opening it. This is the point of the
 * measure: an instance deployed without thinking about it must not become a database
 * open to anyone passing by.
 */
class AuthServiceTest {

    /** An in-memory accounts table - these rules have nothing to do with SQL. */
    static class ComptesEnMemoire implements AppUserRepository {
        private final Map<UUID, AppUser> parId = new HashMap<>();

        @Override
        public AppUser save(AppUser user) {
            parId.put(user.id(), user);
            return user;
        }

        @Override
        public Optional<AppUser> findByEmail(String email) {
            return parId.values().stream().filter(u -> u.email().equals(AppUser.normaliserEmail(email))).findFirst();
        }

        @Override
        public Optional<AppUser> findByPseudo(String pseudo) {
            return parId.values().stream()
                    .filter(u -> AppUser.normaliserPseudo(u.pseudo()).equals(AppUser.normaliserPseudo(pseudo)))
                    .findFirst();
        }

        @Override
        public Optional<AppUser> findById(UUID id) {
            return Optional.ofNullable(parId.get(id));
        }

        @Override
        public java.util.List<AppUser> lister() {
            return java.util.List.copyOf(parId.values());
        }

        @Override
        public List<AppUser> lockAdministrators() {
            return parId.values().stream().filter(AppUser::admin).toList();
        }

        @Override
        public void supprimer(UUID id) {
            parId.remove(id);
        }

        @Override
        public boolean isEmpty() {
            return parId.isEmpty();
        }
    }

    /** A recognisable encoder: this test is about authorization, not cryptography. */
    static final PasswordEncoder ENCODEUR = new PasswordEncoder() {
        @Override
        public String encode(CharSequence brut) {
            return "hache:" + brut;
        }

        @Override
        public boolean matches(CharSequence brut, String hache) {
            return hache.equals(encode(brut));
        }
    };

    private final ComptesEnMemoire comptes = new ComptesEnMemoire();
    private final Map<String, Instant> links = new HashMap<>();
    private final InvitationRepository invitations = new InvitationRepository() {
        @Override
        public void add(String tokenHash, UUID createdBy, Instant expiresAt, Instant now) {
            links.put(tokenHash, expiresAt);
        }

        @Override
        public void addForFriend(String tokenHash, UUID createdBy, Instant expiresAt, Instant now) {
            throw new UnsupportedOperationException();
        }

        @Override
        public Optional<UUID> friendAuthor(String tokenHash, Instant now) {
            return Optional.empty();
        }

        @Override
        public Optional<UUID> consumeForFriend(String tokenHash, Instant now) {
            return Optional.empty();
        }

        @Override
        public boolean isWaiting(String tokenHash, Instant now) {
            return links.containsKey(tokenHash) && now.isBefore(links.get(tokenHash));
        }

        @Override
        public boolean consume(String tokenHash, Instant now) {
            Instant expiresAt = links.remove(tokenHash);
            return expiresAt != null && now.isBefore(expiresAt);
        }
    };

    private AuthService service(String codeInvitation) {
        return new AuthService(comptes, invitations, ENCODEUR, codeInvitation);
    }

    @Test
    void le_premier_compte_est_libre_et_reprend_la_collection_deja_en_base() {
        AppUser premier = service("").creer("Romain@Example.COM", "un-mot-de-passe", "Romain", null);

        assertThat(premier.id()).isEqualTo(DefaultOwner.ID);
        // The address is stored in lowercase: two accounts cannot
        // differ only by case.
        assertThat(premier.email()).isEqualTo("romain@example.com");
        assertThat(premier.passwordHash()).isEqualTo("hache:un-mot-de-passe");
    }

    @Test
    void a_reset_link_lasts_an_hour_works_once_and_replaces_the_one_before() {
        Instant[] now = {Instant.parse("2026-12-16T20:00:00Z")};
        Clock clock = new Clock() {
            @Override
            public ZoneId getZone() {
                return ZoneOffset.UTC;
            }

            @Override
            public Clock withZone(ZoneId zone) {
                return this;
            }

            @Override
            public Instant instant() {
                return now[0];
            }
        };
        AuthService service = new AuthService(comptes, invitations, ENCODEUR, "", clock);
        AppUser bob = comptes.save(AppUser.nouveau("bob@example.com", "hache:oublie", "bob"));
        UUID administrator = comptes.save(AppUser.nouveau("ada@example.com", "hache:x", "ada").withAdmin(true)).id();

        String replaced = service.createResetLink(bob.id(), administrator).token();
        String token = service.createResetLink(bob.id(), administrator).token();
        assertDead(service, replaced);

        // Too short: refused, and the link still works.
        assertThatThrownBy(() -> service.resetPassword(token, "court")).hasMessageContaining("au moins 10");
        now[0] = now[0].plus(Duration.ofMinutes(59));
        assertThat(service.resetPassword(token, "un-tout-nouveau").passwordHash()).isEqualTo("hache:un-tout-nouveau");
        assertDead(service, token);

        String late = service.createResetLink(bob.id(), administrator).token();
        now[0] = now[0].plus(Duration.ofHours(1));
        assertDead(service, late);

        assertThatThrownBy(() -> service.createResetLink(bob.id(), bob.id())).isInstanceOf(IllegalStateException.class);
    }

    @Test
    void a_reset_link_dies_when_its_author_is_no_longer_an_administrator() {
        AuthService service = new AuthService(comptes, invitations, ENCODEUR, "", Clock.systemUTC());
        AppUser bob = comptes.save(AppUser.nouveau("bob@example.com", "hache:oublie", "bob"));
        AppUser ada = comptes.save(AppUser.nouveau("ada@example.com", "hache:x", "ada").withAdmin(true));
        String token = service.createResetLink(bob.id(), ada.id()).token();

        comptes.save(ada.withAdmin(false));

        assertDead(service, token);
    }

    @Test
    void a_password_too_long_to_be_kept_is_refused_and_leaves_the_reset_link_usable() {
        AuthService service = new AuthService(comptes, invitations, ENCODEUR, "", Clock.systemUTC());
        AppUser bob = comptes.save(AppUser.nouveau("bob@example.com", "hache:oublie", "bob"));
        AppUser ada = comptes.save(AppUser.nouveau("ada@example.com", "hache:x", "ada").withAdmin(true));
        String token = service.createResetLink(bob.id(), ada.id()).token();

        // 37 letters, 74 bytes: BCrypt reads 72.
        assertThatThrownBy(() -> service.resetPassword(token, "é".repeat(37))).hasMessageContaining("trop long");

        assertThat(service.resetPassword(token, "une-phrase-plus-courte").id()).isEqualTo(bob.id());
    }

    private static void assertDead(AuthService service, String token) {
        assertThatThrownBy(() -> service.resetPassword(token, "un-tout-nouveau")).hasMessageContaining("plus valable");
    }

    @Test
    void sans_code_configure_la_creation_se_ferme_apres_le_premier_compte() {
        AuthService service = service("");
        service.creer("premier@example.com", "un-mot-de-passe", "Premier", null);

        assertThat(service.creationOuverte()).isFalse();
        assertThatThrownBy(() -> service.creer("second@example.com", "un-mot-de-passe", "Second", null))
                .isInstanceOf(AuthService.CreationInterdite.class)
                // A closed door is not a guess: the caller must not count it as one.
                .isNotInstanceOf(AuthService.InvalidInviteCode.class);
    }

    @Test
    void a_wrong_invite_code_is_reported_as_such_so_that_guessing_can_be_counted() {
        AuthService service = service("SESAME");
        service.creer("premier@example.com", "un-mot-de-passe", "Premier", null);

        assertThatThrownBy(() -> service.creer("second@example.com", "un-mot-de-passe", "Second", "WRONG"))
                .isInstanceOf(AuthService.InvalidInviteCode.class)
                .hasMessage("Invitation invalide ou déjà utilisée.");
    }

    @Test
    void avec_un_code_configure_seul_le_bon_code_ouvre() {
        AuthService service = service("SESAME");
        service.creer("premier@example.com", "un-mot-de-passe", "Premier", null);

        assertThatThrownBy(() -> service.creer("second@example.com", "un-mot-de-passe", "Second", "sesame"))
                .isInstanceOf(AuthService.CreationInterdite.class);
        assertThatThrownBy(() -> service.creer("second@example.com", "un-mot-de-passe", "Second", null))
                .isInstanceOf(AuthService.CreationInterdite.class);

        AppUser second = service.creer("second@example.com", "un-mot-de-passe", "Second", "  SESAME ");

        // A NEW identifier: the second account starts on an empty collection,
        // it does not join the first one's.
        assertThat(second.id()).isNotEqualTo(DefaultOwner.ID);
    }

    @Test
    void deux_comptes_ne_partagent_pas_une_adresse_meme_ecrite_autrement() {
        AuthService service = service("SESAME");
        service.creer("romain@example.com", "un-mot-de-passe", "Romain", null);

        assertThatThrownBy(() -> service.creer("ROMAIN@example.com", "un-autre-passe", "Autre", "SESAME"))
                .isInstanceOf(AuthService.CreationRefusee.class)
                .hasMessageContaining("existe déjà");
    }

    @Test
    void un_mot_de_passe_trop_court_est_refuse_avec_la_raison() {
        assertThatThrownBy(() -> service("").creer("romain@example.com", "court", "Romain", null))
                .isInstanceOf(AuthService.CreationRefusee.class)
                .hasMessageContaining(String.valueOf(AuthService.LONGUEUR_MINIMALE_MOT_DE_PASSE));
    }

    @Test
    void une_adresse_qui_n_en_est_manifestement_pas_une_est_refusee() {
        AuthService service = service("");

        assertThatThrownBy(() -> service.creer("romain", "un-mot-de-passe", "Romain", null))
                .isInstanceOf(AuthService.CreationRefusee.class);
        assertThatThrownBy(() -> service.creer("romain@local", "un-mot-de-passe", "Romain", null))
                .isInstanceOf(AuthService.CreationRefusee.class);
        assertThatThrownBy(() -> service.creer("  ", "un-mot-de-passe", "Romain", null))
                .isInstanceOf(AuthService.CreationRefusee.class);
    }

    @Test
    void un_pseudo_vide_ferme_la_porte_plutot_que_de_recopier_l_adresse() {
        // Before the username, a name left empty was replaced by the e-mail
        // address. The menu avatar then showed someone's address, and
        // two accounts could have the same name: this fallback no longer exists.
        assertThatThrownBy(() -> service("").creer("romain@example.com", "un-mot-de-passe", "   ", null))
                .isInstanceOf(AuthService.CreationRefusee.class)
                .hasMessageContaining("pseudo");
    }

    @Test
    void un_pseudo_mal_forme_est_refuse_avec_une_phrase_qui_dit_la_regle() {
        AuthService service = service("");

        // Too short, a space, an at sign, and a start that cannot be read.
        for (String refuse : new String[] { "ro", "jean dupont", "romain@local", "-romain" }) {
            assertThatThrownBy(() -> service.creer("romain@example.com", "un-mot-de-passe", refuse, null))
                    .as("username refused: %s", refuse)
                    .isInstanceOf(AuthService.CreationRefusee.class)
                    .hasMessageContaining("pseudo");
        }
    }

    @Test
    void un_pseudo_accentue_est_accepte() {
        // Refusing "Rémi" in a French application would be a technical
        // rule disguised as a product rule.
        AppUser compte = service("").creer("remi@example.com", "un-mot-de-passe", "Rémi", null);

        assertThat(compte.pseudo()).isEqualTo("Rémi");
    }

    @Test
    void deux_comptes_ne_peuvent_pas_porter_le_meme_pseudo_a_la_casse_pres() {
        AuthService service = service("le-code");
        service.creer("premier@example.com", "un-mot-de-passe", "Romain", null);

        assertThatThrownBy(() -> service.creer("second@example.com", "un-mot-de-passe", "romain", "le-code"))
                .isInstanceOf(AuthService.CreationRefusee.class)
                .hasMessageContaining("déjà pris");
    }
}
