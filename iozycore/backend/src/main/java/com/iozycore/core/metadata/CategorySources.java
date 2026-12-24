package com.iozycore.core.metadata;

import java.util.List;
import java.util.Map;

/**
 * Extension point: the sources of one universe, in the order they are asked.
 * A source without its key is left out: a switch for it would do nothing.
 */
public interface CategorySources {

    List<MetadataSource> sources();

    /** What is wrong with a source: its key is not set, or it has spent its quota. */
    enum Problem { KEY_MISSING, QUOTA_REACHED }

    /** The sources with a known problem, also those left out of {@link #sources}. No source is called to know it. */
    default Map<MetadataSource, Problem> problems() {
        return Map.of();
    }
}
