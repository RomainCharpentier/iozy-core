package com.iozycore.core.application.insights;

import com.iozycore.core.domain.catalog.EntityType;
import com.iozycore.core.domain.insights.DiscoveryCandidate;

import java.util.List;

/**
 * Extension point of the core: a universe proposes works close to the owned
 * ones, from a signal of its own (same author for mangas, similar games at
 * IGDB, shared mechanics for board games). The home page uses it for its ideas
 * when the language model gives none.
 */
public interface DiscoverySource {

    boolean supports(EntityType entityType);

    /** Best first, never an owned work. Never throws: a silent source gives an empty list. */
    List<DiscoveryCandidate> discover(EntityType entityType);
}
