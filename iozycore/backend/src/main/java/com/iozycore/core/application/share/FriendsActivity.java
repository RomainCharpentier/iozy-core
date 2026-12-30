package com.iozycore.core.application.share;

import com.iozycore.core.application.auth.UtilisateurCourant;
import com.iozycore.core.application.share.Friends.Friend;
import com.iozycore.core.domain.share.Friendships;
import com.iozycore.core.domain.share.Friendships.Link;
import com.iozycore.core.domain.share.SharedActivity;
import com.iozycore.core.domain.share.SharedActivity.Kind;
import com.iozycore.core.domain.share.SharedActivity.News;
import com.iozycore.core.domain.user.AppUserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Predicate;

/**
 * The news of the home page (owner, 2026-12-16): what the friends of the
 * account added, rated or finished. Unlike the public page it shows ratings,
 * so it has its own switch, off by default, and only an accepted friend reads it.
 */
@Service
@RequiredArgsConstructor
public class FriendsActivity {

    /** One tile. {@code rating} null: none. */
    public record Tile(Friend who, UUID entityId, UUID entityTypeId, String title, String coverImageUrl, Kind kind,
                       Integer rating, String comment, LocalDate day) {
    }

    /** A comment a friend opened. {@code variantId} null: about the whole work. */
    public record FriendComment(Friend who, UUID variantId, Integer rating, String comment) {
    }

    private static final int TILES = 8;
    /** A first import is hundreds of works in one day: it must not push everyone else off the home page. */
    private static final int TILES_PER_FRIEND_AND_DAY = 4;
    /** shortcut: the full list stops here, add pages when someone reaches its end. */
    private static final int ALL = 200;

    private final SharedActivity activity;
    private final Friendships friendships;
    private final Friends friends;
    private final AppUserRepository accounts;
    private final UtilisateurCourant utilisateurCourant;

    /** @param all every news up to {@link #ALL}, instead of the few of the home page */
    public List<Tile> news(boolean all) {
        Map<UUID, Friend> people = friendsOf(utilisateurCourant.proprietaire(), activity::isShared);
        if (people.isEmpty()) return List.of();
        return activity.latest(people.keySet(), all ? ALL : TILES_PER_FRIEND_AND_DAY, all ? ALL : TILES).stream()
                .map((News news) -> new Tile(people.get(news.ownerId()), news.entityId(),
                        news.entityTypeId(), news.title(), news.coverImageUrl(), news.kind(), news.rating(), news.comment(),
                        news.day()))
                .toList();
    }

    /** What friends opened on a work. Each comment is opened by itself: the switch of the wall says nothing of them. */
    public List<FriendComment> commentsOn(UUID entityId) {
        Map<UUID, Friend> people = friendsOf(utilisateurCourant.proprietaire(), friend -> true);
        if (people.isEmpty()) return List.of();
        return activity.commentsOn(entityId, people.keySet()).stream()
                .map(c -> new FriendComment(people.get(c.ownerId()), c.variantId(), c.rating(), c.comment()))
                .toList();
    }

    /** The accepted friends, as one sees them. */
    private Map<UUID, Friend> friendsOf(UUID me, Predicate<UUID> keep) {
        Map<UUID, Friend> people = new HashMap<>();
        friendships.of(me).stream()
                .filter(Link::accepted)
                .map(link -> link.other(me))
                .filter(keep)
                .forEach(id -> accounts.findById(id).ifPresent(account -> people.put(id, friends.seen(account))));
        return people;
    }

    public boolean isShared() {
        return activity.isShared(utilisateurCourant.proprietaire());
    }

    public void setShared(boolean shared) {
        activity.setShared(utilisateurCourant.proprietaire(), shared);
    }
}
