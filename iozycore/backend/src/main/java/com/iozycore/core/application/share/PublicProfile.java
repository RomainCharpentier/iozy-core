package com.iozycore.core.application.share;

import com.iozycore.core.application.NotFoundException;
import com.iozycore.core.application.auth.UtilisateurCourant;
import com.iozycore.core.application.share.SharedSpace.Reader;
import com.iozycore.core.domain.catalog.EntityRepository;
import com.iozycore.core.domain.share.AccountAvatar;
import com.iozycore.core.domain.share.FavoriteWorks;
import com.iozycore.core.domain.share.ProfileVisibility;
import com.iozycore.core.domain.user.AppUserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.time.YearMonth;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * The public page of an account, at /u/pseudo (owner, 2026-12-10): public by
 * default, its owner can close it. It shows the photo, the favorite works, the
 * works really owned and the wishes. Since 2026-12-11 it is the only way to
 * share (no secret link, no gift list), and it IS the profile: the owner sees
 * the same page on Profil, even closed, with all their own ratings and comments.
 */
@Service
@RequiredArgsConstructor
public class PublicProfile {

    private final AppUserRepository accounts;
    private final ProfileVisibility visibility;
    private final ReadOnBehalfOf readOnBehalfOf;
    private final SharedSpaceQuery sharedSpaceQuery;
    private final UtilisateurCourant utilisateurCourant;
    private final FavoriteWorks favorites;
    private final AccountAvatar avatars;
    private final EntityRepository entities;
    private final Friends friends;

    /** Empty when nobody has this pseudo, the page is closed, or it would show nothing - a friend opens it even then. */
    public Optional<SharedSpace> read(String pseudo) {
        // The visitor has no account: the isolation cannot come from the session.
        // It comes from the PSEUDO, which names the owner whose data is read.
        return openAccount(pseudo)
                .flatMap(owner -> {
                    Reader reader = readerOf(owner);
                    return Optional.of(spaceOf(owner, reader))
                            .filter(space -> reader == Reader.FRIEND || !space.showsNothing());
                });
    }

    /** The page of the signed-in account for itself - even closed, even empty. */
    public SharedSpace mine() {
        return spaceOf(utilisateurCourant.proprietaire(), Reader.OWNER);
    }

    /** The photo of an open page; empty when there is none or the page is closed. */
    public Optional<byte[]> avatarOf(String pseudo) {
        return openAccount(pseudo).flatMap(avatars::find).map(AccountAvatar.Avatar::jpeg);
    }

    public Optional<byte[]> myAvatar() {
        return avatars.find(utilisateurCourant.proprietaire()).map(AccountAvatar.Avatar::jpeg);
    }

    /** When the photo of an account last changed, in milliseconds; null without photo. */
    public Long avatarVersion(UUID accountId) {
        return avatars.updatedAt(accountId).map(Instant::toEpochMilli).orElse(null);
    }

    /**
     * Keeps the centre square of the image, encoded again ({@link AvatarImage}).
     *
     * @return the new version of the photo
     * @throws IllegalArgumentException not an image this server reads, or too large
     */
    public long setAvatar(byte[] upload) {
        byte[] jpeg = AvatarImage.square(upload);
        Instant now = Instant.now();
        avatars.save(utilisateurCourant.proprietaire(), jpeg, now);
        return now.toEpochMilli();
    }

    public void removeAvatar() {
        avatars.delete(utilisateurCourant.proprietaire());
    }

    /** The ids of the favorite works of the signed-in account, the oldest first. */
    public List<UUID> favoriteIds() {
        return favorites.of(utilisateurCourant.proprietaire());
    }

    /**
     * @param next the favorite it goes before (an undo), or {@code null}: last
     * @throws NotFoundException     no such work in the catalog
     * @throws IllegalStateException the favorites are full
     */
    public void addFavorite(UUID entityId, UUID next) {
        entities.findById(entityId).orElseThrow(() -> new NotFoundException("Cette œuvre n'existe plus."));
        UUID owner = utilisateurCourant.proprietaire();
        List<UUID> chosen = favorites.of(owner);
        if (chosen.contains(entityId)) return;
        if (chosen.size() >= FavoriteWorks.MAX) {
            throw new IllegalStateException("tu as déjà " + FavoriteWorks.MAX + " favoris, c'est le maximum.");
        }
        if (next == null) favorites.add(owner, entityId);
        else favorites.addBefore(owner, entityId, next);
    }

    public void removeFavorite(UUID entityId) {
        favorites.remove(utilisateurCourant.proprietaire(), entityId);
    }

    public boolean isPublic() {
        return visibility.isPublic(utilisateurCourant.proprietaire());
    }

    public void setPublic(boolean open) {
        visibility.setPublic(utilisateurCourant.proprietaire(), open);
    }

    public boolean showsRatings() {
        return visibility.showsRatings(utilisateurCourant.proprietaire());
    }

    public void setShowsRatings(boolean shown) {
        visibility.setShowsRatings(utilisateurCourant.proprietaire(), shown);
    }

    private Optional<UUID> openAccount(String pseudo) {
        return accounts.findByPseudo(pseudo)
                .filter(account -> visibility.isPublic(account.id()))
                .map(account -> account.id());
    }

    /** The owner on their own public address reads what anyone reads: it is how they check it. */
    private Reader readerOf(UUID ownerId) {
        return utilisateurCourant.id().filter(reader -> friends.are(reader, ownerId)).isPresent() ? Reader.FRIEND : Reader.VISITOR;
    }

    private SharedSpace spaceOf(UUID ownerId, Reader reader) {
        boolean ratings = visibility.showsRatings(ownerId);
        SharedSpace space = readOnBehalfOf.run(ownerId, () -> sharedSpaceQuery.current(reader, ratings));
        // The month only: the day and the hour say nothing a visitor needs.
        YearMonth memberSince = accounts.findById(ownerId)
                .map(account -> YearMonth.from(account.createdAt().atZone(ZoneOffset.UTC)))
                .orElse(null);
        return space.with(sharedSpaceQuery.favorites(favorites.of(ownerId)), avatarVersion(ownerId), memberSince,
                reader == Reader.OWNER ? friends.allOf(ownerId) : friends.publicFriendsOf(ownerId));
    }
}
