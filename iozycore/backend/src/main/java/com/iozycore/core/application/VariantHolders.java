package com.iozycore.core.application;

import java.util.UUID;

/**
 * The accounts that hold a catalogue volume - a copy, an experience or a wish
 * on it - all accounts together (F-03). Like {@link EntityReferenceCounter},
 * it crosses the owner isolation on purpose: a shared volume must not leave the
 * catalogue while another account still holds it.
 */
@FunctionalInterface
public interface VariantHolders {

    long accountsHolding(UUID variantId);
}
