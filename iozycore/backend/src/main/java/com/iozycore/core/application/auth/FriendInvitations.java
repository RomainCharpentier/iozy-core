package com.iozycore.core.application.auth;

import com.iozycore.core.application.NotFoundException;
import com.iozycore.core.application.auth.AuthService.Invitation;
import com.iozycore.core.domain.share.Friendships;
import com.iozycore.core.domain.share.Friendships.Link;
import com.iozycore.core.domain.user.AppUser;
import com.iozycore.core.domain.user.AppUserRepository;
import com.iozycore.core.domain.user.InvitationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Instant;
import java.util.UUID;

/**
 * A link one hands to a friend (owner, 2026-12-31): whoever uses it, with a new
 * account or the one they have, is a friend at once. Making the link is the
 * yes of one, using it the yes of the other. Used once, for a week.
 */
@Service
@RequiredArgsConstructor
public class FriendInvitations {

    static final String DEAD = "Ce lien n'est plus valable : demandes-en un autre.";

    private final AuthService accounts;
    private final AppUserRepository users;
    private final InvitationRepository invitations;
    private final Friendships friendships;
    private final Clock clock = Clock.systemUTC();

    public Invitation create(UUID author) {
        Instant now = clock.instant();
        Invitation invitation = new Invitation(AuthService.newToken(), now.plus(AuthService.INVITATION_VALIDITY));
        invitations.addForFriend(AuthService.hashOf(invitation.token()), author, invitation.expiresAt(), now);
        return invitation;
    }

    /** Who made the link. */
    public AppUser author(String token) {
        return invitations.friendAuthor(hash(token), clock.instant()).flatMap(users::findById)
                .orElseThrow(() -> new NotFoundException(DEAD));
    }

    public boolean isWaiting(String token) {
        return invitations.friendAuthor(hash(token), clock.instant()).isPresent();
    }

    /** The account of an invitation: with a friend link, a friend of its author too. */
    @Transactional
    public AppUser createAccount(String email, String password, String pseudo, String code) {
        var author = invitations.friendAuthor(hash(code), clock.instant());
        AppUser account = accounts.creer(email, password, pseudo, code);
        author.ifPresent(friend -> friendships.befriend(friend, account.id()));
        return account;
    }

    /** For an account that exists already. */
    @Transactional
    public void accept(String token, UUID account) {
        UUID author = author(token).id();
        if (author.equals(account)) {
            throw new IllegalArgumentException("C'est ton propre lien : envoie-le à quelqu'un d'autre.");
        }
        // Friends already: the link stays good for someone else.
        if (friendships.between(author, account).filter(Link::accepted).isPresent()) return;
        if (!use(hash(token), account)) {
            throw new NotFoundException(DEAD);
        }
    }

    /** Uses a link up. False when it is dead: a new account does without its friend. */
    boolean use(String tokenHash, UUID account) {
        var author = invitations.consumeForFriend(tokenHash, clock.instant());
        author.ifPresent(friend -> friendships.befriend(friend, account));
        return author.isPresent();
    }

    static String hash(String token) {
        return AuthService.hashOf(token == null ? "" : token.trim());
    }
}
