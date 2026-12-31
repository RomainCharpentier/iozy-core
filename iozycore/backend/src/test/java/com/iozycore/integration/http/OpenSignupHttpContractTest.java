package com.iozycore.integration.http;

import com.iozycore.core.domain.user.AccountMail;
import com.iozycore.core.domain.user.AppUser;
import com.iozycore.core.domain.user.AppUserRepository;
import com.iozycore.integration.PostgresIntegrationTest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import tools.jackson.databind.ObjectMapper;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Signing up without an invitation, on an instance that can send e-mails. */
@AutoConfigureMockMvc
@Import(OpenSignupHttpContractTest.Mailbox.class)
class OpenSignupHttpContractTest extends PostgresIntegrationTest {

    @TestConfiguration
    static class Mailbox {
        static final List<String> TEXTS = new ArrayList<>();

        @Bean
        @Primary
        AccountMail testMail() {
            return new AccountMail() {
                @Override
                public boolean configured() {
                    return true;
                }

                @Override
                public void send(String to, String subject, String text) {
                    TEXTS.add(text);
                }
            };
        }
    }

    @Autowired private MockMvc mockMvc;
    @Autowired private AppUserRepository users;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private JdbcTemplate jdbc;

    @BeforeEach
    void anInstanceInService() {
        Mailbox.TEXTS.clear();
        if (users.isEmpty()) {
            users.save(AppUser.premier("owner@example.com", "{noop}x", "owner"));
        }
    }

    private ResultActions send(String path, Map<String, String> body) throws Exception {
        return mockMvc.perform(post("/api/auth/" + path).with(csrf()).contentType("application/json")
                .content(objectMapper.writeValueAsString(body)));
    }

    private ResultActions register(String email, String pseudo) throws Exception {
        return send("register", Map.of("email", email, "motDePasse", "un-mot-de-passe", "pseudo", pseudo));
    }

    @Test
    void the_link_opens_the_account_and_a_session_once() throws Exception {
        mockMvc.perform(get("/api/auth/etat")).andExpect(jsonPath("$.openSignup").value(true))
                .andExpect(jsonPath("$.creationOuverte").value(true));
        register("ana@example.com", "ana").andExpect(status().isAccepted())
                .andExpect(jsonPath("$.confirmationSent").value(true));
        // Not an account yet: the password does not sign in.
        send("login", Map.of("email", "ana@example.com", "motDePasse", "un-mot-de-passe"))
                .andExpect(status().isUnauthorized());

        String token = Mailbox.TEXTS.getFirst().replaceAll("(?s).*#(\\S+).*", "$1");
        var opened = send("confirm-email", Map.of("token", token)).andExpect(status().isOk())
                .andExpect(jsonPath("$.admin").value(false)).andReturn();
        mockMvc.perform(get("/api/auth/me").session((MockHttpSession) opened.getRequest().getSession(false)))
                .andExpect(jsonPath("$.email").value("ana@example.com"));
        assertThat(jdbc.queryForObject("SELECT count(*) FROM pending_signup", Integer.class)).isZero();
        send("confirm-email", Map.of("token", token)).andExpect(status().isBadRequest());
    }

    @Test
    void a_late_link_opens_nothing() throws Exception {
        register("late@example.com", "late").andExpect(status().isAccepted());
        jdbc.update("UPDATE pending_signup SET expires_at = now() - interval '1 minute'");
        send("confirm-email", Map.of("token", Mailbox.TEXTS.getFirst().replaceAll("(?s).*#(\\S+).*", "$1")))
                .andExpect(status().isBadRequest());
        assertThat(users.findByEmail("late@example.com")).isEmpty();
    }

    @Test
    void a_mailbox_is_never_flooded() throws Exception {
        // A refused form sends nothing, so it does not count.
        register("flood@example.com", "a b").andExpect(status().isBadRequest());
        for (int i = 0; i < 5; i++) {
            mockMvc.perform(post("/api/auth/register").with(csrf()).with(from("10.0.0." + i))
                    .contentType("application/json").content(objectMapper.writeValueAsString(Map.of(
                            "email", "flood@example.com", "motDePasse", "un-mot-de-passe", "pseudo", "flood"))))
                    .andExpect(status().isAccepted());
        }
        mockMvc.perform(post("/api/auth/register").with(csrf()).with(from("10.0.0.9"))
                .contentType("application/json").content(objectMapper.writeValueAsString(Map.of(
                        "email", "flood@example.com", "motDePasse", "un-mot-de-passe", "pseudo", "flood"))))
                .andExpect(status().isTooManyRequests());
        assertThat(Mailbox.TEXTS).hasSize(5);
    }

    private static org.springframework.test.web.servlet.request.RequestPostProcessor from(String address) {
        return request -> {
            request.setRemoteAddr(address);
            return request;
        };
    }
}
