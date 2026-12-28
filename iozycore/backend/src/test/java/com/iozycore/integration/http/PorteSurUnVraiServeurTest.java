package com.iozycore.integration.http;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.client.RestTestClient;
import org.testcontainers.postgresql.PostgreSQLContainer;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * <b>The door, on a real server - because MockMvc lies on one precise
 * point.</b>
 *
 * <h2>The defect that no other test could see</h2>
 * A 404 is not written directly: the container <b>redirects it
 * internally</b> to the error page, and since Spring Security 6 this
 * redirection goes through the security chain again. A rule that does not allow it
 * therefore turns the 404 meant for an anonymous visitor into a <b>401</b>.
 * <p>
 * MockMvc does not replay this redirection: it returned 404, and the tests
 * passed. It was by opening a share link in a real browser that
 * the 401 appeared - on the only surface of the application whose
 * recipient has, by definition, no account.
 *
 * <h2>Why so few cases here</h2>
 * This test starts a real server, so a second Spring context: it is costly.
 * It therefore does not repeat what {@link AuthHttpContractTest} already covers - it
 * checks the only three responses whose meaning the error redirection changes:
 * what must stay open, what must stay closed, and the 404 of an unknown
 * share link.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class PorteSurUnVraiServeurTest {

    // The container of PostgresIntegrationTest cannot be reused here: this
    // class cannot inherit from it (it needs its own webEnvironment,
    // and above all NO @Transactional - the server answers in another thread).
    @SuppressWarnings("resource")
    private static final PostgreSQLContainer POSTGRES =
            new PostgreSQLContainer("postgres:16-alpine").withReuse(true);

    static {
        POSTGRES.start();
    }

    @DynamicPropertySource
    static void proprietes(DynamicPropertyRegistry registre) {
        registre.add("spring.datasource.url", POSTGRES::getJdbcUrl);
        registre.add("spring.datasource.username", POSTGRES::getUsername);
        registre.add("spring.datasource.password", POSTGRES::getPassword);
    }

    @LocalServerPort
    private int port;

    private RestTestClient.ResponseSpec read(String path) {
        return RestTestClient.bindToServer().baseUrl("http://localhost:" + port).build().get().uri(path).exchange();
    }

    @Test
    void une_page_publique_inconnue_rend_404_a_un_visiteur_anonyme_et_non_401() {
        RestTestClient.ResponseSpec reponse = read("/api/public/profiles/pseudo-qui-n-existe-pas");

        // A 401 here would mean "create an account to see this page" - which
        // empties of its meaning the only feature planned for people
        // who will never have one.
        reponse.expectStatus().isNotFound();
    }

    @Test
    void an_old_share_link_answers_404_to_an_anonymous_visitor() {
        // The secret links are gone (2026-12-11): one already sent must stop working.
        RestTestClient.ResponseSpec reponse = read("/api/public/share/un-ancien-jeton");

        reponse.expectStatus().isNotFound();
    }

    @Test
    void une_collection_reste_fermee_a_qui_n_a_pas_de_compte() {
        read("/api/entities/search").expectStatus().isUnauthorized();
    }

    @Test
    void l_etat_de_l_instance_reste_lisible_sans_compte() {
        read("/api/auth/etat").expectStatus().isOk();
    }

    /**
     * The sign-in brake counts failures per client address. nginx APPENDS the
     * real address to {@code X-Forwarded-For} and keeps what the client wrote
     * before it. The address must come from the right end of that list, past
     * the trusted proxies: read from the left, a script changes it at each try
     * and never meets the brake. Only a real server runs Tomcat's reading of
     * this header, which MockMvc skips.
     */
    @Test
    void the_sign_in_brake_ignores_an_address_written_by_the_client() throws Exception {
        int last = 0;
        for (int attempt = 0; attempt < 6; attempt++) {
            // What nginx sends: a forged address from the client, then the real one.
            last = signInWithAWrongPassword("198.51.100." + attempt + ", 203.0.113.77").statusCode();
        }

        assertThat(last).isEqualTo(HttpStatus.TOO_MANY_REQUESTS.value());
    }

    /** The setting that lets the reason through is renamed by Spring now and then, without a word. */
    @Test
    void a_refusal_carries_the_sentence_written_for_the_reader() throws Exception {
        HttpResponse<String> refusal = signInWithAWrongPassword("203.0.113.78");

        assertThat(refusal.statusCode()).isEqualTo(HttpStatus.UNAUTHORIZED.value());
        assertThat(refusal.body()).contains("Adresse ou mot de passe incorrect.");
    }

    // java.net.http and not RestTestClient: the JDK client behind the latter
    // throws on a 401 answer to a POST instead of returning it.
    private HttpResponse<String> signInWithAWrongPassword(String forwardedFor) throws Exception {
        String xsrf = read("/api/auth/etat").returnResult(String.class).getResponseHeaders()
                .get(HttpHeaders.SET_COOKIE).stream()
                .filter(cookie -> cookie.startsWith("XSRF-TOKEN="))
                .map(cookie -> cookie.substring("XSRF-TOKEN=".length(), cookie.indexOf(';')))
                .findFirst().orElseThrow();
        HttpRequest request = HttpRequest.newBuilder(URI.create("http://localhost:" + port + "/api/auth/login"))
                .header("Content-Type", "application/json")
                .header("Cookie", "XSRF-TOKEN=" + xsrf)
                .header("X-XSRF-TOKEN", xsrf)
                .header("X-Forwarded-For", forwardedFor)
                .POST(HttpRequest.BodyPublishers.ofString(
                        "{\"email\":\"personne@exemple.test\",\"motDePasse\":\"pas-le-bon\"}"))
                .build();
        return HttpClient.newHttpClient().send(request, HttpResponse.BodyHandlers.ofString());
    }
}
