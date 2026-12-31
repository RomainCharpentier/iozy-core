package com.iozycore.core.api.share;

import com.iozycore.core.application.auth.AuthService;
import com.iozycore.core.application.auth.FriendInvitations;
import com.iozycore.core.application.auth.UtilisateurCourant;
import com.iozycore.core.application.share.Friends;
import com.iozycore.core.application.share.FriendsActivity;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

/** The friends of the signed-in account: one asks from the other's page, the other accepts. */
@RestController
@RequestMapping("/api/friends")
@Tag(name = "Sharing")
@RequiredArgsConstructor
public class FriendsController {

    private final Friends friends;
    private final FriendsActivity activity;
    private final FriendInvitations invitations;
    private final UtilisateurCourant utilisateurCourant;

    @Operation(summary = "The friends, the requests received and the requests sent")
    @GetMapping
    public Friends.MyFriends mine() {
        return friends.mine();
    }

    @Operation(summary = "The open pages whose pseudo contains the text (two letters at least), the closest first")
    @GetMapping("/search")
    public List<Friends.Friend> search(@RequestParam("q") String text) {
        return friends.search(text);
    }

    @Operation(summary = "What the friends who share it added, rated or finished, the newest first. "
            + "A few for the home page, or all of it")
    @GetMapping("/activity")
    public List<FriendsActivity.Tile> activity(@RequestParam(defaultValue = "false") boolean all) {
        return activity.news(all);
    }

    @Operation(summary = "The comments friends opened on a work, the newest first")
    @GetMapping("/comments")
    public List<FriendsActivity.FriendComment> comments(@RequestParam UUID entityId) {
        return activity.commentsOn(entityId);
    }

    @Operation(summary = "A link that makes whoever uses it a friend: once, for a week. Its secret is shown here only")
    @PostMapping("/invitations")
    @ResponseStatus(HttpStatus.CREATED)
    public AuthService.Invitation invite() {
        return invitations.create(utilisateurCourant.proprietaire());
    }

    public record InvitationToken(String token) {
    }

    @Operation(summary = "Become a friend of the author of a link. 404 when it is unknown, already used or a week old, "
            + "400 for one's own")
    @PostMapping("/invitations/accept")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void accept(@RequestBody InvitationToken link) {
        invitations.accept(link.token(), utilisateurCourant.proprietaire());
    }

    @Operation(summary = "Ask an account to be friends, or accept when it already asked. "
            + "404 when the pseudo does not exist, 400 for one's own pseudo")
    @PutMapping("/{pseudo}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void add(@PathVariable String pseudo) {
        friends.add(pseudo);
    }

    @Operation(summary = "Withdraw a request, refuse one, or remove a friend")
    @DeleteMapping("/{pseudo}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void remove(@PathVariable String pseudo) {
        friends.remove(pseudo);
    }
}
