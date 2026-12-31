package com.iozycore.manga.metadata;

import com.iozycore.core.domain.catalog.EntityType;

import java.util.Collection;
import java.util.Map;

/** Covers read by the ISBN of a volume, for the printings the volume searches have no image of. */
public interface CoversByIsbn {

    /** ISBN asked to image address; an ISBN without a cover is absent. Empty when the source is off or silent. */
    Map<String, String> coversOf(EntityType entityType, Collection<String> isbns);
}
