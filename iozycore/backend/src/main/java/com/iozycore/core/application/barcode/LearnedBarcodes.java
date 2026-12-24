package com.iozycore.core.application.barcode;

import java.util.Optional;
import java.util.UUID;

/** The barcodes this installation was taught, shared by all accounts. */
public interface LearnedBarcodes {

    Optional<Learned> find(String code);

    /** Learns the code, or corrects it. */
    void save(String code, Learned learned, UUID learnedBy);

    /** @param variantId the precise volume, or {@code null} for the whole work */
    record Learned(UUID entityId, UUID variantId) {
    }
}
