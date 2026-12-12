package com.iozycore.core.application.share;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/**
 * What a visitor of a public page (/u/pseudo) receives, serialized as is: the
 * works really owned, by universe, and the wishes.
 *
 * <h2>What is deliberately absent</h2>
 * No id but the one of the work in the shared catalog ({@code entityId}): a
 * signed-in visitor opens its page from a cover (owner, 2026-12-12), and that
 * page shows the VISITOR's own data. No id of an ownership, a volume or a wish,
 * no deep link into the collection of the owner. No price paid, no estimated value, no acquisition date, no rating
 * or personal comment, no tag, no relationship, no history, no purchase
 * analysis, no recorded price, no account information. These records are built
 * field by field from the domain, never an internal model serialized as is.
 * Any addition here must redo this reasoning.
 */
public record SharedSpace(List<SharedUniverse> collection, List<SharedWishlistItem> wishlist,
                          List<SharedFavorite> favorites, Long avatarVersion) {

    /** The same space with the favorites and the photo of its owner ({@code avatarVersion} null: no photo). */
    public SharedSpace with(List<SharedFavorite> favorites, Long avatarVersion) {
        return new SharedSpace(collection, wishlist, favorites, avatarVersion);
    }

    /** Nothing to show: the page answers 404, like a closed one. Not "isEmpty": Jackson would publish it. */
    public boolean showsNothing() {
        return collection.isEmpty() && wishlist.isEmpty() && favorites.isEmpty();
    }

    /** A favorite work, in the order its owner chose them: a title and a cover, nothing more. */
    public record SharedFavorite(UUID entityId, String title, String coverImageUrl) {
    }

    public record SharedUniverse(String label, List<SharedCollectionItem> items) {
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
