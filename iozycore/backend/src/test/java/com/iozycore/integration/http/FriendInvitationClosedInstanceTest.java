package com.iozycore.integration.http;

import com.iozycore.core.application.auth.FriendInvitations;
import com.iozycore.core.domain.share.Friendships;
import com.iozycore.core.domain.user.AppUser;
import com.iozycore.core.domain.user.AppUserRepository;
import com.iozycore.integration.PostgresIntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** On an instance closed to sign-ups, a friend link lets in nobody that its author could not let in. */
@AutoConfigureMockMvc
class FriendInvitationClosedInstanceTest extends PostgresIntegrationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private AppUserRepository users;
    @Autowired private FriendInvitations invitations;
    @Autowired private Friendships friendships;

    private ResultActions register(String pseudo, String link) throws Exception {
        return mockMvc.perform(post("/api/auth/register").with(csrf()).contentType("application/json").content(
                """
                {"email":"%s@example.com","motDePasse":"un-mot-de-passe","pseudo":"%s","codeInvitation":"%s"}
                """.formatted(pseudo, pseudo, link)));
    }

    @Test
    void only_the_link_of_an_administrator_creates_an_account() throws Exception {
        AppUser member = users.save(AppUser.nouveau("lea@example.com", "{noop}x", "lea"));
        AppUser admin = users.save(AppUser.nouveau("ada@example.com", "{noop}x", "ada").withAdmin(true));

        register("tom", invitations.create(member.id()).token()).andExpect(status().isForbidden());

        String link = invitations.create(admin.id()).token();
        register("tom", link).andExpect(status().isCreated());
        AppUser tom = users.findByPseudo("tom").orElseThrow();
        assertThat(friendships.between(admin.id(), tom.id())).get().matches(Friendships.Link::accepted);
        register("eve", link).andExpect(status().isForbidden());
    }
}
