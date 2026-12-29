package com.iozycore.core.application.share;

import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * What a visitor of a public page (/u/pseudo) receives, serialized as is: the
 * works really owned, by universe, and the wishes. Its owner receives the same
 * shape on Profil, with all their ratings and comments ({@link Reader#OWNER}).
 *
 * <h2>What is deliberately absent</h2>
 * No id but the one of the work in the shared catalog ({@code entityId}): a
 * signed-in visitor opens its page from a cover (owner, 2026-12-12), and that
 * page shows the VISITOR's own data. No id of an ownership, a volume or a wish,
 * no deep link into the collection of the owner. No price paid, no estimated value, no
 * tag, no relationship, no purchase analysis, no recorded price, no e-mail. No rating
 * unless the owner chose to show them (2026-12-29, off by default). No comment, except
 * to a friend, the ones opened to friends, their rating with them.
 *
 * <p>Shown since 2026-12-12, at the owner's request: the day the newest works
 * arrived and since when a work is in progress (both in {@code activity}), the
 * order in which the works arrived ({@code newestFirst}, without its dates), the
 * ranks of the Tier Lists, the month the account was created and the number of copies held. The friends too: accepted links
 * toward open pages, a pseudo and a photo each. These records are built
 * field by field from the domain, never an internal model serialized as is.
 * Any addition here must redo this reasoning.
 */
public record SharedSpace(List<SharedUniverse> collection, List<SharedWishlistItem> wishlist,
                          List<SharedFavorite> favorites, Long avatarVersion, YearMonth memberSince, long copies,
                          List<SharedNews> activity, List<UUID> newestFirst, Map<UUID, Integer> ratings,
                          List<SharedTierList> tierLists,
                          List<Friends.Friend> friends) {

    /** The same space with what lives outside the collection: favorites, photo ({@code null}: none), account age, friends. */
    public SharedSpace with(List<SharedFavorite> favorites, Long avatarVersion, YearMonth memberSince,
                            List<Friends.Friend> friends) {
        return new SharedSpace(collection, wishlist, favorites, avatarVersion, memberSince, copies, activity, newestFirst,
                ratings, tierLists, friends);
    }

    /** Nothing to show: the page answers 404, like a closed one. Not "isEmpty": Jackson would publish it. */
    public boolean showsNothing() {
        return collection.isEmpty() && wishlist.isEmpty() && favorites.isEmpty();
    }

    /** A favorite work, in the order its owner chose them: a title and a cover, nothing more. Also a ranked work. */
    public record SharedFavorite(UUID entityId, String title, String coverImageUrl) {
    }

    /** Who reads the page: it decides which ratings and comments are in it. */
    public enum Reader { OWNER, FRIEND, VISITOR }

    public enum NewsKind { ADDED, STARTED, PLAYED, FINISHED, DROPPED, RATED, COMMENTED }

    /** What the account did with a work, one day. {@code rating} and {@code comment} null: none, or not for this reader. */
    public record SharedNews(UUID entityId, String title, String coverImageUrl, NewsKind kind, Integer rating,
                             String comment, LocalDate day) {
    }

    /** A Tier List its owner made, with its ranked rows only, best first. */
    public record SharedTierList(String name, List<SharedTierRow> rows) {
    }

    /** {@code rank}: a letter, S to F. */
    public record SharedTierRow(String rank, List<SharedFavorite> works) {
    }

    /** {@code code} and {@code colorKey} (null: the default of the code) name its color: only the client knows the shades. */
    public record SharedUniverse(String label, String code, String colorKey, List<SharedCollectionItem> items) {
    }

    /**
     * @param editions         editions really owned of this work (often only one,
     *                         empty when none is given)
     * @param ownedVolumeCount number of DISTINCT volumes owned - 0 for a work owned
     *                         without a specific volume (game, one-shot without a number)
     * @param totalVolumes     known total of the series, null if unknown: the progress is
     *                         then not shown rather than guessed
     */
    public record SharedCollectionItem(UUID entityId, String title, String coverImageUrl, List<String> editions,
                                       int ownedVolumeCount, Integer totalVolumes) {
    }

    /** A wish: enough to recognize it to give it, nothing more. */
    public record SharedWishlistItem(UUID entityId, String title, String coverImageUrl, LocalDate addedAt) {
    }
}
