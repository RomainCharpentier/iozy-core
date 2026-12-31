package com.iozycore.core.application.share;

import com.iozycore.core.application.NotFoundException;
import com.iozycore.core.application.auth.UtilisateurCourant;
import com.iozycore.core.domain.share.AccountAvatar;
import com.iozycore.core.domain.share.Friendships;
import com.iozycore.core.domain.share.Friendships.Link;
import com.iozycore.core.domain.share.ProfileVisibility;
import com.iozycore.core.domain.user.AppUser;
import com.iozycore.core.domain.user.AppUserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.function.Predicate;

/**
 * Friends (owner, 2026-12-12): one account asks from the other's page, the
 * other accepts from its home screen. Until then the request is only seen by
 * the two of them; once accepted, each appears on the other's public page.
 */
@Service
@RequiredArgsConstructor
public class Friends {

    /** An account as another one sees it: its pseudo and its photo ({@code avatarVersion} null: none). */
    public record Friend(String pseudo, Long avatarVersion) {
    }

    /** The friends, the requests received (to answer) and the requests sent (waiting). */
    public record MyFriends(List<Friend> friends, List<Friend> received, List<Friend> sent) {
    }

    static final String UNKNOWN = "Ce compte n'existe pas.";
    static final int SEARCH_LIMIT = 8;

    private final Friendships friendships;
    private final AppUserRepository accounts;
    private final AccountAvatar avatars;
    private final ProfileVisibility visibility;
    private final UtilisateurCourant utilisateurCourant;

    public MyFriends mine() {
        UUID me = utilisateurCourant.proprietaire();
        List<Link> links = friendships.of(me);
        return new MyFriends(
                friendsOf(me, links, Link::accepted),
                friendsOf(me, links, link -> !link.accepted() && link.addressee().equals(me)),
                friendsOf(me, links, link -> !link.accepted() && link.requester().equals(me)));
    }

    /** Ask, or accept when the other already asked. Asking twice changes nothing. */
    public void add(String pseudo) {
        UUID me = utilisateurCourant.proprietaire();
        UUID other = account(pseudo).id();
        if (other.equals(me)) {
            throw new IllegalArgumentException("On ne peut pas s'ajouter soi-même en ami.");
        }
        Optional<Link> link = friendships.between(me, other);
        if (link.isEmpty()) {
            // Same answer as the closed page itself: a request must not confirm that the account exists.
            if (!visibility.isPublic(other)) throw new NotFoundException(UNKNOWN);
            friendships.request(me, other);
        } else if (!link.get().accepted() && link.get().requester().equals(other)) {
            friendships.accept(other, me);
        }
    }

    /** Withdraw a request, refuse one, or remove a friend: the link goes, whoever asked. */
    public void remove(String pseudo) {
        UUID me = utilisateurCourant.proprietaire();
        UUID other = account(pseudo).id();
        friendships.remove(me, other);
    }

    /**
     * The open pages whose pseudo contains the text, for the search: a page
     * closed or empty answers 404, so it is not offered. Two letters at least.
     */
    public List<Friend> search(String text) {
        String wanted = AppUser.normaliserPseudo(text);
        if (wanted.length() < 2) return List.of();
        // shortcut: every account read in memory; fine for a personal instance, a SQL LIKE past a few hundred.
        return accounts.lister().stream()
                .filter(account -> AppUser.normaliserPseudo(account.pseudo()).contains(wanted))
                .filter(account -> visibility.isPublic(account.id()) && visibility.showsSomething(account.id()))
                .sorted(Comparator.comparing((AppUser account) -> !AppUser.normaliserPseudo(account.pseudo()).startsWith(wanted))
                        .thenComparing(AppUser::pseudo, String.CASE_INSENSITIVE_ORDER))
                .limit(SEARCH_LIMIT)
                .map(this::seen)
                .toList();
    }

    /** Whether two accounts are friends: asked and accepted. */
    boolean are(UUID one, UUID other) {
        return friendships.between(one, other).filter(Link::accepted).isPresent();
    }

    /** The friends shown on a public page: accepted links only, toward pages that answer (open and not empty). */
    public List<Friend> publicFriendsOf(UUID owner) {
        return friendsOf(owner, friendships.of(owner),
                link -> link.accepted() && visibility.isPublic(link.other(owner))
                        && visibility.showsSomething(link.other(owner)));
    }

    /** The friends an account sees on its own page: every accepted link, or a new account would show on one side only. */
    List<Friend> allOf(UUID owner) {
        return friendsOf(owner, friendships.of(owner), Link::accepted);
    }

    private List<Friend> friendsOf(UUID account, List<Link> links, Predicate<Link> keep) {
        return links.stream()
                .filter(keep)
                .map(link -> accounts.findById(link.other(account)))
                .flatMap(Optional::stream)
                .map(this::seen)
                .sorted(Comparator.comparing(Friend::pseudo, String.CASE_INSENSITIVE_ORDER))
                .toList();
    }

    /** The account as another one sees it. */
    Friend seen(AppUser account) {
        return new Friend(account.pseudo(), avatars.updatedAt(account.id()).map(Instant::toEpochMilli).orElse(null));
    }

    private AppUser account(String pseudo) {
        return accounts.findByPseudo(pseudo).orElseThrow(() -> new NotFoundException(UNKNOWN));
    }
}
