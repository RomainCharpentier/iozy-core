package com.iozycore.core.api.share;

import com.iozycore.core.application.share.Friends;
import com.iozycore.core.application.share.FriendsActivity;
import com.iozycore.core.application.share.Gifts;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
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
    private final Gifts gifts;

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

    @Operation(summary = "The wishes of a friend, each with the one who gives it. 404 when the account is not a friend "
            + "or its page is closed: the owner of the wishes can never read who gives what")
    @GetMapping("/{pseudo}/gifts")
    public List<Gifts.Gift> gifts(@PathVariable String pseudo) {
        return gifts.of(pseudo);
    }

    @Operation(summary = "Give this wish. 409 when someone else already does, 404 when it left the list")
    @PutMapping("/{pseudo}/gifts/{wishId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void give(@PathVariable String pseudo, @PathVariable UUID wishId) {
        gifts.take(pseudo, wishId);
    }

    @Operation(summary = "Stop giving this wish")
    @DeleteMapping("/{pseudo}/gifts/{wishId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void stopGiving(@PathVariable String pseudo, @PathVariable UUID wishId) {
        gifts.release(wishId);
    }
}
