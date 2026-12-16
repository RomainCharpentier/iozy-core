package com.iozycore.core.application.share;

import com.iozycore.core.application.NotFoundException;
import com.iozycore.core.application.auth.UtilisateurCourant;
import com.iozycore.core.domain.share.Friendships;
import com.iozycore.core.domain.share.GiftReservations;
import com.iozycore.core.domain.share.ProfileVisibility;
import com.iozycore.core.domain.user.AppUser;
import com.iozycore.core.domain.user.AppUserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.UUID;

/**
 * "I give this one" on the wishes of a friend, so that two friends never give
 * the same thing (A-12).
 *
 * <p>Friends only, on an open page: anyone else gets the 404 of an unknown
 * account. The friends see who gives what. The owner of the wishes is not
 * their own friend, so no route tells them: the surprise stays.
 */
@Service
@RequiredArgsConstructor
public class Gifts {

    /** {@code label}: the volume, null for the whole work. {@code giver}: null while nobody gives it. */
    public record Gift(UUID wishId, UUID entityId, String label, Friends.Friend giver, boolean mine) {
    }

    private final GiftReservations reservations;
    private final Friendships friendships;
    private final Friends friends;
    private final AppUserRepository accounts;
    private final ProfileVisibility visibility;
    private final UtilisateurCourant utilisateurCourant;

    public List<Gift> of(String pseudo) {
        UUID me = utilisateurCourant.proprietaire();
        return reservations.of(friend(pseudo)).stream()
                .map(wish -> new Gift(wish.id(), wish.entityId(), wish.label(),
                        wish.giver() == null ? null : accounts.findById(wish.giver()).map(friends::seen).orElse(null),
                        me.equals(wish.giver())))
                .toList();
    }

    /** @throws IllegalStateException someone else took it first */
    public void take(String pseudo, UUID wishId) {
        if (reservations.of(friend(pseudo)).stream().noneMatch(wish -> wish.id().equals(wishId))) {
            throw new NotFoundException("Cette envie n'est plus dans sa liste.");
        }
        if (!reservations.take(wishId, utilisateurCourant.proprietaire())) {
            throw new IllegalStateException("Quelqu'un d'autre l'offre déjà.");
        }
    }

    public void release(UUID wishId) {
        reservations.release(wishId, utilisateurCourant.proprietaire());
    }

    private UUID friend(String pseudo) {
        return accounts.findByPseudo(pseudo).map(AppUser::id)
                .filter(visibility::isPublic)
                .filter(id -> friendships.between(utilisateurCourant.proprietaire(), id)
                        .filter(Friendships.Link::accepted).isPresent())
                .orElseThrow(() -> new NotFoundException(Friends.UNKNOWN));
    }
}
