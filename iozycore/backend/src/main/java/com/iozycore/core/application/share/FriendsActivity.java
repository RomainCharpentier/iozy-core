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

/**
 * The wall of the home page (owner, 2026-12-16): what the account and its
 * friends added, rated or finished. Unlike the public page it shows ratings,
 * so it has its own switch, off by default, and only an accepted friend reads it.
 */
@Service
@RequiredArgsConstructor
public class FriendsActivity {

    /** One tile. {@code mine}: the signed-in account itself. {@code rating} null: none. */
    public record Tile(Friend who, boolean mine, UUID entityId, String title, String coverImageUrl, Kind kind,
                       Integer rating, LocalDate day) {
    }

    private static final int TILES = 24;

    private final SharedActivity activity;
    private final Friendships friendships;
    private final Friends friends;
    private final AppUserRepository accounts;
    private final UtilisateurCourant utilisateurCourant;

    public List<Tile> wall() {
        UUID me = utilisateurCourant.proprietaire();
        Map<UUID, Friend> people = new HashMap<>();
        accounts.findById(me).ifPresent(account -> people.put(me, friends.seen(account)));
        friendships.of(me).stream()
                .filter(Link::accepted)
                .map(link -> link.other(me))
                .filter(activity::isShared)
                .forEach(id -> accounts.findById(id).ifPresent(account -> people.put(id, friends.seen(account))));
        // A visitor is nobody: no account, no friend.
        if (people.isEmpty()) return List.of();
        return activity.latest(people.keySet(), TILES).stream()
                .map((News news) -> new Tile(people.get(news.ownerId()), news.ownerId().equals(me), news.entityId(),
                        news.title(), news.coverImageUrl(), news.kind(), news.rating(), news.day()))
                .toList();
    }

    public boolean isShared() {
        return activity.isShared(utilisateurCourant.proprietaire());
    }

    public void setShared(boolean shared) {
        activity.setShared(utilisateurCourant.proprietaire(), shared);
    }
}
