package com.iozycore.core.domain.shared;

import java.util.UUID;

/**
 * Thrown when someone tries to delete a Volume (Variant) while
 * Ownerships or Experiences still reference it - the FK constraints
 * {@code ownership.variant_id} / {@code experience.variant_id} would
 * otherwise reject the deletion with a raw SQL error rather than a clear message.
 * Same invariant as {@link EntityDeletionNotAllowedException}: data
 * never disappears silently.
 * <p>
 * Target catalog model Series -> Edition -> Volume: a Volume exists
 * independently of its ownership (see Entity.removeVariant / VariantDeletionService)
 * - this guard protects an EXPLICIT deletion, it never applies
 * automatically when an Ownership is simply sold/lost/deleted.
 */
public class VariantDeletionNotAllowedException extends RuntimeException {

    public VariantDeletionNotAllowedException(UUID variantId, long ownershipCount, long experienceCount) {
        // The web shows this message as is: French words only, no id.
        super("Impossible de supprimer ce tome : il a encore " + EntityDeletionNotAllowedException.list(
                EntityDeletionNotAllowedException.count(ownershipCount, "exemplaire", "exemplaires"),
                EntityDeletionNotAllowedException.count(experienceCount, "expérience", "expériences")) + ".");
    }

    private VariantDeletionNotAllowedException(String message) {
        super(message);
    }

    /** Another account owns, lived or wants this shared volume (F-03). */
    public static VariantDeletionNotAllowedException heldByOtherAccounts(long accounts) {
        return new VariantDeletionNotAllowedException("Impossible de supprimer ce tome : "
                + (accounts > 1 ? accounts + " autres comptes l'ont dans leur collection ou leurs envies."
                        : "un autre compte l'a dans sa collection ou ses envies."));
    }
}
