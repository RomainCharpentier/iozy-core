package com.iozycore.integration.http;

import com.iozycore.core.application.auth.AppUserDetailsService;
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
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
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

    private String token(ResultActions answer) throws Exception {
        return objectMapper.readTree(answer.andReturn().getResponse().getContentAsString()).get("token").asString();
    }

    private AppUserDetailsService.Principal member(String pseudo) {
        return AppUserDetailsService.Principal.of(users.save(AppUser.nouveau(pseudo + "@example.com", "{noop}x", pseudo)));
    }

    private String friendLinkOf(AppUserDetailsService.Principal author) throws Exception {
        return token(mockMvc.perform(post("/api/friends/invitations").with(user(author)).with(csrf()))
                .andExpect(status().isCreated()));
    }

    private ResultActions accept(String link, AppUserDetailsService.Principal account) throws Exception {
        return mockMvc.perform(post("/api/friends/invitations/accept").with(user(account)).with(csrf())
                .contentType("application/json").content(objectMapper.writeValueAsString(Map.of("token", link))));
    }

    private ResultActions friendsOf(AppUserDetailsService.Principal account) throws Exception {
        return mockMvc.perform(get("/api/friends").with(user(account)));
    }

    @Test
    void a_friend_link_makes_a_friend_of_the_new_account_once_its_address_is_confirmed() throws Exception {
        var lea = member("lea");
        String link = friendLinkOf(lea);
        send("friend-invitation", Map.of("token", link)).andExpect(status().isOk())
                .andExpect(jsonPath("$.pseudo").value("lea")).andExpect(jsonPath("$.canCreateAccount").value(true));

        send("register", Map.of("email", "tom@example.com", "motDePasse", "un-mot-de-passe", "pseudo", "tom",
                "codeInvitation", link)).andExpect(status().isAccepted());
        friendsOf(lea).andExpect(jsonPath("$.friends").isEmpty());

        send("confirm-email", Map.of("token", Mailbox.TEXTS.getFirst().replaceAll("(?s).*#(\\S+).*", "$1")))
                .andExpect(status().isOk());
        friendsOf(lea).andExpect(jsonPath("$.friends[0].pseudo").value("tom"));
        send("friend-invitation", Map.of("token", link)).andExpect(status().isNotFound());
    }

    @Test
    void a_friend_link_works_once_for_an_account_that_exists_and_answers_a_request_that_waits() throws Exception {
        var lea = member("lea");
        var tom = member("tom");
        String link = friendLinkOf(lea);
        accept(link, lea).andExpect(status().isBadRequest());
        jdbc.update("INSERT INTO friendship (owner_id, friend_id) VALUES (?, ?)", tom.id(), lea.id());

        accept(link, tom).andExpect(status().isNoContent());
        friendsOf(tom).andExpect(jsonPath("$.friends[0].pseudo").value("lea")).andExpect(jsonPath("$.sent").isEmpty());
        accept(link, member("eve")).andExpect(status().isNotFound());

        // Friends already: a new link is not spent for nothing.
        String second = friendLinkOf(lea);
        accept(second, tom).andExpect(status().isNoContent());
        accept(second, member("zoe")).andExpect(status().isNoContent());
    }

    private static org.springframework.test.web.servlet.request.RequestPostProcessor from(String address) {
        return request -> {
            request.setRemoteAddr(address);
            return request;
        };
    }
}
