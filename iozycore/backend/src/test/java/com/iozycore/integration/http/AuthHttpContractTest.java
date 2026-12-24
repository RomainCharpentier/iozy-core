package com.iozycore.integration.http;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.iozycore.core.application.admin.GestionDesComptes;
import com.iozycore.integration.PostgresIntegrationTest;
import com.iozycore.core.domain.user.AppUser;
import com.iozycore.core.domain.user.AppUserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.MockMvc;

import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * <b>The door itself.</b>
 *
 * <p>All the other contract tests act in the name of a connected account (see
 * {@link RequetesAuthentifiees}): they check what the application does
 * <i>once you are in</i>. This one does the opposite - it knocks as
 * <b>anonymous</b>, and checks what opens and what closes.
 *
 * <h2>What is at stake</h2>
 * A route forgotten in the list of exceptions, and a whole collection is
 * readable by whoever finds the address. One route too many protected, and a share
 * link stops working for its recipient - who has no
 * account and never will. Both errors are silent: nothing in
 * the application changes its look.
 */
@AutoConfigureMockMvc
class AuthHttpContractTest extends PostgresIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private AppUserRepository comptes;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private org.springframework.security.crypto.password.PasswordEncoder encoder;

    @Autowired
    private GestionDesComptes gestionDesComptes;

    private String json(Object valeur) throws Exception {
        return objectMapper.writeValueAsString(valeur);
    }

    // ------------------------------------------------------- What is closed

    @Test
    void une_collection_ne_se_lit_pas_sans_compte() throws Exception {
        mockMvc.perform(get("/api/entities/search")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/ownerships")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/insights/stats")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/wishlist")).andExpect(status().isUnauthorized());
    }

    @Test
    void une_ecriture_anonyme_n_atteint_jamais_le_controleur() throws Exception {
        // With the CSRF token, so that the refusal really comes from the lack of an
        // account and not from a missing token - two different refusals.
        mockMvc.perform(post("/api/entities").with(csrf()).contentType("application/json").content("{}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void la_version_du_serveur_ne_se_lit_pas_avant_de_s_etre_connecte() throws Exception {
        // Knowing the exact version of a server is as useful to exploit it
        // as to attack it, and nobody needs to read it BEFORE getting in:
        // it is shown in the Settings, not on the door.
        mockMvc.perform(get("/api/version")).andExpect(status().isUnauthorized());
    }

    @Test
    void une_fois_connecte_la_version_dit_quelle_livraison_tourne() throws Exception {
        MockHttpSession session = connecter();

        // "dev" outside a container: it is the default value, and the fact
        // that it comes out proves that the property is wired up to here. In
        // production, the image engraves the SHA of the delivered commit there.
        mockMvc.perform(get("/api/version").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.version").value("dev"));
    }

    @Test
    void la_documentation_de_l_api_est_une_carte_des_routes_donc_elle_se_ferme_aussi() throws Exception {
        mockMvc.perform(get("/v3/api-docs")).andExpect(status().isUnauthorized());
    }

    // ------------------------------------------------------- What is open

    @Test
    void une_page_publique_reste_lisible_par_qui_n_a_pas_de_compte() throws Exception {
        // This is the whole reason for these routes. An unknown pseudo returns 404,
        // which proves that the request did reach the controller.
        mockMvc.perform(get("/api/public/profiles/pseudo-qui-n-existe-pas"))
                .andExpect(status().isNotFound());
    }

    @Test
    void l_etat_de_l_instance_se_lit_sans_compte_puisqu_il_dit_s_il_en_faut_un() throws Exception {
        mockMvc.perform(get("/api/auth/etat"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.aucunCompte").exists())
                .andExpect(jsonPath("$.creationOuverte").exists());
    }

    // ------------------------------------------------------------ The login

    @Test
    void creer_le_premier_compte_connecte_du_meme_geste() throws Exception {
        var creation = mockMvc.perform(post("/api/auth/register").with(csrf())
                        .contentType("application/json")
                        .content(json(Map.of("email", "premier@example.com", "motDePasse", "un-mot-de-passe",
                                "pseudo", "Premier"))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.email").value("premier@example.com"))
                // The hash never goes out to a client.
                .andExpect(jsonPath("$.passwordHash").doesNotExist())
                .andExpect(jsonPath("$.motDePasse").doesNotExist())
                .andReturn();

        mockMvc.perform(get("/api/auth/me").session(sessionOuverte(creation)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("premier@example.com"));
    }

    @Test
    void se_connecter_change_de_session_plutot_que_de_promouvoir_l_ancienne() throws Exception {
        // Session fixation: an identifier obtained BEFORE logging in must
        // never become a connected session. Someone able to set
        // a cookie on the browser of a third person would otherwise wait for them to
        // log in to inherit their session.
        MockHttpSession avant = new MockHttpSession();
        var connexion = mockMvc.perform(post("/api/auth/register").session(avant).with(csrf())
                        .contentType("application/json")
                        .content(json(Map.of("email", "fixation@example.com", "motDePasse", "un-mot-de-passe",
                                "pseudo", "Fixation"))))
                .andExpect(status().isCreated())
                .andReturn();

        assertThat(sessionOuverte(connexion).getId()).isNotEqualTo(avant.getId());
        assertThat(avant.isInvalid()).isTrue();
    }

    @Test
    void une_session_ouverte_donne_acces_a_la_collection() throws Exception {
        MockHttpSession session = connecter();

        mockMvc.perform(get("/api/entities/search").session(session)).andExpect(status().isOk());
    }

    @Test
    void se_deconnecter_referme_vraiment() throws Exception {
        MockHttpSession session = connecter();

        mockMvc.perform(post("/api/auth/logout").session(session).with(csrf()))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/entities/search").session(session)).andExpect(status().isUnauthorized());
    }

    @Test
    void une_adresse_inconnue_et_un_mot_de_passe_faux_repondent_la_meme_chose() throws Exception {
        connecter();

        String refusPourAdresseInconnue = echecDeConnexion("personne@example.com", "un-mot-de-passe");
        String refusPourMotDePasseFaux = echecDeConnexion("connecte@example.com", "pas-le-bon-passe");

        // Telling the two apart would offer an account existence test.
        assertThat(refusPourAdresseInconnue).isEqualTo(refusPourMotDePasseFaux);
    }

    @Test
    void too_many_wrong_passwords_answer_429_even_with_the_right_one() throws Exception {
        connecter();
        // Its own IP, so that the count does not leak into other tests.
        String ip = "203.0.113.45";

        for (int i = 0; i < 5; i++) {
            mockMvc.perform(post("/api/auth/login").with(csrf()).with(r -> { r.setRemoteAddr(ip); return r; })
                            .contentType("application/json")
                            .content(json(Map.of("email", "connecte@example.com", "motDePasse", "pas-le-bon"))))
                    .andExpect(status().isUnauthorized());
        }

        var refus = mockMvc.perform(post("/api/auth/login").with(csrf()).with(r -> { r.setRemoteAddr(ip); return r; })
                        .contentType("application/json")
                        .content(json(Map.of("email", "connecte@example.com", "motDePasse", "un-mot-de-passe"))))
                .andExpect(status().isTooManyRequests())
                .andReturn();
        assertThat(refus.getResponse().getErrorMessage()).contains("Trop de tentatives");

        // Another IP is not blocked: the brake does not lock the owner out of the account.
        mockMvc.perform(post("/api/auth/login").with(csrf()).with(r -> { r.setRemoteAddr("203.0.113.46"); return r; })
                        .contentType("application/json")
                        .content(json(Map.of("email", "connecte@example.com", "motDePasse", "un-mot-de-passe"))))
                .andExpect(status().isOk());
    }

    @Test
    void la_creation_est_fermee_apres_le_premier_compte_faute_de_code_configure() throws Exception {
        connecter();

        mockMvc.perform(post("/api/auth/register").with(csrf()).contentType("application/json")
                        .content(json(Map.of("email", "second@example.com", "motDePasse", "un-mot-de-passe",
                                "pseudo", "Second"))))
                .andExpect(status().isForbidden());
    }

    // ------------------------------------------------------- The profile

    @Test
    void nobody_changes_a_profile_without_a_session() throws Exception {
        mockMvc.perform(patch("/api/auth/me").with(csrf()).contentType("application/json")
                        .content(json(Map.of("pseudo", "Anonyme"))))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void a_profile_change_without_the_csrf_token_is_refused() throws Exception {
        MockHttpSession session = connecter();

        mockMvc.perform(patch("/api/auth/me").session(session).contentType("application/json")
                        .content(json(Map.of("pseudo", "Force"))))
                .andExpect(status().isForbidden());
    }

    // ------------------------------------------------------------------ CSRF

    @Test
    void une_ecriture_sans_jeton_est_refusee_meme_avec_une_session_valide() throws Exception {
        // This is exactly the shape of a request triggered by a third-party
        // page: the session cookie goes by itself, the token does not.
        MockHttpSession session = connecter();

        mockMvc.perform(post("/api/auth/logout").session(session))
                .andExpect(status().isForbidden());
    }

    // ------------------------------------------------ An account that disappears

    @Test
    void un_compte_supprime_perd_sa_session_a_la_requete_suivante() throws Exception {
        // A real session, opened through the door - it is the one that holds the
        // principal, and it is the one that used to survive the deletion of the account.
        MockHttpSession session = connecter();
        String id = objectMapper.readTree(mockMvc.perform(get("/api/auth/me").session(session))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString()).get("id").asText();

        // Deleted by someone else: an administrator does not delete
        // themselves (see GestionDesComptes), and the route itself has its own
        // tests. What is checked here is what happens to the
        // session, not the administration door.
        AppUser administrator = comptes.save(AppUser.nouveau("admin@example.com", "hash", "admin").withAdmin(true));
        gestionDesComptes.supprimer(UUID.fromString(id), administrator.id());

        // The next request knows nobody anymore: 401, as without
        // a session - and the session is closed, not only refused.
        mockMvc.perform(get("/api/auth/me").session(session))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error").value("Ce compte n'existe plus."));
        assertThat(session.isInvalid()).isTrue();
    }

    // ------------------------------------------------------------ The password

    @Test
    void changing_the_password_asks_for_the_current_one_and_closes_the_other_sessions() throws Exception {
        MockHttpSession here = connecter();
        String email = objectMapper.readTree(mockMvc.perform(get("/api/auth/me").session(here))
                .andReturn().getResponse().getContentAsString()).get("email").asText();
        MockHttpSession elsewhere = signIn(email, "un-mot-de-passe");

        mockMvc.perform(put("/api/auth/password").session(here).with(csrf()).contentType("application/json")
                        .content(json(Map.of("currentPassword", "pas-le-bon", "newPassword", "un-tout-nouveau"))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("Ce n'est pas ton mot de passe actuel."));
        mockMvc.perform(get("/api/auth/me").session(elsewhere)).andExpect(status().isOk());

        MockHttpSession after = (MockHttpSession) mockMvc.perform(put("/api/auth/password").session(here).with(csrf())
                        .contentType("application/json")
                        .content(json(Map.of("currentPassword", "un-mot-de-passe", "newPassword", "un-tout-nouveau"))))
                .andExpect(status().isNoContent()).andReturn().getRequest().getSession(false);

        mockMvc.perform(get("/api/auth/me").session(after)).andExpect(status().isOk());
        mockMvc.perform(get("/api/auth/me").session(elsewhere)).andExpect(status().isUnauthorized());
        assertThat(elsewhere.isInvalid()).isTrue();
        echecDeConnexion(email, "un-mot-de-passe");
        signIn(email, "un-tout-nouveau");
    }

    @Test
    void a_reset_link_opens_the_account_once_and_only_an_administrator_makes_one() throws Exception {
        MockHttpSession administrator = connecter();
        AppUser forgetful = comptes.save(AppUser.nouveau("bob@example.com", "oublie", "bob"));
        MockHttpSession visit = sessionOuverte(mockMvc.perform(post("/api/auth/visite").with(csrf()))
                .andExpect(status().isOk()).andReturn());

        mockMvc.perform(post("/api/admin/comptes/" + forgetful.id() + "/reset-link").session(visit).with(csrf()))
                .andExpect(status().isForbidden());
        String token = objectMapper.readTree(mockMvc.perform(
                        post("/api/admin/comptes/" + forgetful.id() + "/reset-link").session(administrator).with(csrf()))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.expiresAt").isNotEmpty())
                .andReturn().getResponse().getContentAsString()).get("token").asText();
        String body = json(Map.of("token", token, "newPassword", "un-tout-nouveau"));

        // Opened during a visit: the only write, with leaving, that a visit may do.
        mockMvc.perform(post("/api/auth/reset-password").session(visit).with(csrf())
                        .contentType("application/json").content(body))
                .andExpect(status().isOk()).andExpect(jsonPath("$.pseudo").value("bob"));
        signIn("bob@example.com", "un-tout-nouveau");

        mockMvc.perform(post("/api/auth/reset-password").with(csrf()).contentType("application/json").content(body))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("Ce lien n'est plus valable : demandes-en un autre."));
    }

    // ------------------------------------------------- The address, and leaving

    private org.springframework.test.web.servlet.ResultActions changeEmail(MockHttpSession session, String password,
                                                                           String email) throws Exception {
        return mockMvc.perform(put("/api/auth/email").session(session).with(csrf()).contentType("application/json")
                .content(json(Map.of("currentPassword", password, "email", email))));
    }

    private org.springframework.test.web.servlet.ResultActions deleteAccount(MockHttpSession session, String password)
            throws Exception {
        return mockMvc.perform(post("/api/auth/delete-account").session(session).with(csrf())
                .contentType("application/json").content(json(Map.of("currentPassword", password))));
    }

    /** A second account, not an administrator, with the password "un-mot-de-passe". */
    private AppUser bob() {
        return comptes.save(AppUser.nouveau("bob@example.com", encoder.encode("un-mot-de-passe"), "bob"));
    }

    @Test
    void changing_the_address_asks_for_the_password_and_keeps_every_session() throws Exception {
        MockHttpSession here = connecter();
        bob();
        MockHttpSession elsewhere = signIn("connecte@example.com", "un-mot-de-passe");

        changeEmail(here, "pas-le-bon", "neuve@example.com").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("Ce n'est pas ton mot de passe actuel."));
        changeEmail(here, "un-mot-de-passe", " BOB@example.com").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("Un compte existe déjà avec cette adresse."));
        changeEmail(here, "un-mot-de-passe", "pas une adresse").andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/auth/me").session(here)).andExpect(jsonPath("$.email").value("connecte@example.com"));

        changeEmail(here, "un-mot-de-passe", "Neuve@example.com").andExpect(status().isNoContent());

        for (MockHttpSession session : java.util.List.of(here, elsewhere)) {
            mockMvc.perform(get("/api/auth/me").session(session)).andExpect(status().isOk())
                    .andExpect(jsonPath("$.email").value("neuve@example.com"));
        }
        echecDeConnexion("connecte@example.com", "un-mot-de-passe");
        signIn("neuve@example.com", "un-mot-de-passe");
        signIn("bob@example.com", "un-mot-de-passe");
    }

    @Test
    void deleting_ones_account_closes_its_sessions_and_leaves_the_others_alone() throws Exception {
        MockHttpSession administrator = connecter();
        bob();
        MockHttpSession here = signIn("bob@example.com", "un-mot-de-passe");
        MockHttpSession elsewhere = signIn("bob@example.com", "un-mot-de-passe");

        deleteAccount(here, "pas-le-bon").andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/auth/me").session(here)).andExpect(status().isOk());

        deleteAccount(here, "un-mot-de-passe").andExpect(status().isNoContent());

        assertThat(here.isInvalid()).isTrue();
        mockMvc.perform(get("/api/auth/me").session(elsewhere)).andExpect(status().isUnauthorized());
        echecDeConnexion("bob@example.com", "un-mot-de-passe");
        mockMvc.perform(get("/api/auth/me").session(administrator)).andExpect(status().isOk());
    }

    @Test
    void the_only_administrator_cannot_delete_their_account() throws Exception {
        MockHttpSession session = connecter();
        bob();

        deleteAccount(session, "un-mot-de-passe").andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("Tu es le seul administrateur : nommes-en un autre d'abord."));
        mockMvc.perform(get("/api/auth/me").session(session)).andExpect(status().isOk());
    }

    @Test
    void wrong_passwords_are_counted_together_and_a_visitor_or_nobody_is_refused() throws Exception {
        connecter();
        bob();
        MockHttpSession session = signIn("bob@example.com", "un-mot-de-passe");
        for (int i = 0; i < 3; i++) {
            deleteAccount(session, "pas-le-bon").andExpect(status().isBadRequest());
        }
        for (int i = 0; i < 2; i++) {
            changeEmail(session, "pas-le-bon", "neuve@example.com").andExpect(status().isBadRequest());
        }
        deleteAccount(session, "un-mot-de-passe").andExpect(status().isTooManyRequests());
        changeEmail(session, "un-mot-de-passe", "neuve@example.com").andExpect(status().isTooManyRequests());
        assertThat(comptes.findByEmail("bob@example.com")).isPresent();

        MockHttpSession visit = sessionOuverte(mockMvc.perform(post("/api/auth/visite").with(csrf())).andReturn());
        deleteAccount(visit, "un-mot-de-passe").andExpect(status().isForbidden());
        changeEmail(visit, "un-mot-de-passe", "neuve@example.com").andExpect(status().isForbidden());
        deleteAccount(new MockHttpSession(), "un-mot-de-passe").andExpect(status().isUnauthorized());
        changeEmail(new MockHttpSession(), "un-mot-de-passe", "neuve@example.com")
                .andExpect(status().isUnauthorized());
    }

    // ------------------------------------------------------- The invitations

    @Autowired
    private org.springframework.jdbc.core.JdbcTemplate jdbc;

    private org.springframework.test.web.servlet.ResultActions register(String token, String email, String pseudo)
            throws Exception {
        return mockMvc.perform(post("/api/auth/register").with(csrf())
                // Its own IP: the wrong ones count.
                .with(r -> { r.setRemoteAddr("203.0.113.62"); return r; }).contentType("application/json")
                .content(json(Map.of("email", email, "motDePasse", "un-mot-de-passe", "pseudo", pseudo,
                        "codeInvitation", token))));
    }

    private String invite(MockHttpSession administrator) throws Exception {
        return objectMapper.readTree(mockMvc.perform(post("/api/admin/comptes/invitations")
                        .session(administrator).with(csrf()))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString()).get("token").asText();
    }

    @Test
    void an_invitation_opens_one_account_even_when_creation_is_closed() throws Exception {
        MockHttpSession administrator = connecter();
        String token = invite(administrator);
        assertThat(jdbc.queryForList("SELECT token_hash FROM invitation", String.class))
                .hasSize(1).doesNotContain(token);

        // A taken pseudo does not use the link up.
        register(token, "carla@example.com", "Connecte").andExpect(status().isBadRequest());
        // Opened during a visit: the visitor becomes someone.
        MockHttpSession visit = sessionOuverte(mockMvc.perform(post("/api/auth/visite").with(csrf())).andReturn());
        mockMvc.perform(post("/api/auth/register").session(visit).with(csrf()).contentType("application/json")
                        .content(json(Map.of("email", "carla@example.com", "motDePasse", "un-mot-de-passe",
                                "pseudo", "carla", "codeInvitation", token))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.admin").value(false));
        register(token, "dan@example.com", "dan").andExpect(status().isForbidden());

        String late = invite(administrator);
        jdbc.update("UPDATE invitation SET expires_at = now() - interval '1 minute'");
        register(late, "dan@example.com", "dan").andExpect(status().isForbidden());
        assertThat(comptes.findByPseudo("dan")).isEmpty();

        // Its author is no longer an administrator: the link stops working.
        String orphan = invite(administrator);
        jdbc.update("UPDATE app_user SET is_admin = false WHERE pseudo = 'Connecte'");
        register(orphan, "dan@example.com", "dan").andExpect(status().isForbidden());

        MockHttpSession carla = signIn("carla@example.com", "un-mot-de-passe");
        mockMvc.perform(post("/api/admin/comptes/invitations").session(carla).with(csrf()))
                .andExpect(status().isForbidden());
    }

    // ------------------------------------------------------------------ Tools

    private MockHttpSession signIn(String email, String password) throws Exception {
        return sessionOuverte(mockMvc.perform(post("/api/auth/login").with(csrf()).contentType("application/json")
                        .content(json(Map.of("email", email, "motDePasse", password))))
                .andExpect(status().isOk()).andReturn());
    }

    /** Creates the first account and returns its open session. */
    private MockHttpSession connecter() throws Exception {
        var creation = mockMvc.perform(post("/api/auth/register").with(csrf())
                        .contentType("application/json")
                        .content(json(Map.of("email", "connecte@example.com", "motDePasse", "un-mot-de-passe",
                                "pseudo", "Connecte"))))
                .andExpect(status().isCreated())
                .andReturn();
        return sessionOuverte(creation);
    }

    /**
     * The session that the response has just opened.
     * <p>
     * Logging in opens a NEW one (protection against session
     * fixation): staying on the object passed as input would mean following a
     * stale cookie. A browser, for its part, follows the {@code Set-Cookie}.
     */
    private static MockHttpSession sessionOuverte(org.springframework.test.web.servlet.MvcResult resultat) {
        return (MockHttpSession) resultat.getRequest().getSession(false);
    }

    private String echecDeConnexion(String email, String motDePasse) throws Exception {
        return mockMvc.perform(post("/api/auth/login").with(csrf()).contentType("application/json")
                        .content(json(Map.of("email", email, "motDePasse", motDePasse))))
                .andExpect(status().isUnauthorized())
                .andReturn().getResponse().getErrorMessage();
    }
}
