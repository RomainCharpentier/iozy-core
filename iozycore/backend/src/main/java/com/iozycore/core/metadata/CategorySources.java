package com.iozycore.core.metadata;

import java.util.List;

/**
 * Extension point: the sources of one universe, in the order they are asked.
 * A source without its key is left out: a switch for it would do nothing.
 */
public interface CategorySources {

    List<MetadataSource> sources();
}
