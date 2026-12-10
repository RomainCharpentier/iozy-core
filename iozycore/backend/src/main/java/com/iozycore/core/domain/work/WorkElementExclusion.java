package com.iozycore.core.domain.work;

import java.util.Objects;
import java.util.UUID;

/**
 * "Pas ce tome": one element of a work the collector does not want. It stays
 * listed, but it is never counted as missing.
 *
 * @param label the label of the element when it was excluded ("Tome 12", an expansion)
 */
public record WorkElementExclusion(UUID entityId, String elementKey, String label) {

    public WorkElementExclusion {
        Objects.requireNonNull(entityId, "entityId");
        Objects.requireNonNull(elementKey, "elementKey");
        label = label == null ? "" : label;
    }
}
