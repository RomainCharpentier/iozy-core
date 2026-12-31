package com.iozycore.core.application.insights;

import com.iozycore.core.domain.catalog.Entity;
import com.iozycore.core.domain.catalog.EntityType;
import com.iozycore.core.domain.insights.DiscoveryCandidate;

import java.util.List;

/**
 * Extension point of the core: a universe proposes works close to the owned
 * ones, from a signal of its own (the votes of readers for mangas, similar games
 * at IGDB, shared mechanics for board games). The home page uses it for its ideas
 * when the language model gives none, or before it (see {@link #leads}).
 */
public interface DiscoverySource {

    boolean supports(EntityType entityType);

    /** Its ideas are good enough to come before the model: the model is asked only when there are none. */
    default boolean leads() {
        return false;
    }

    /** Best first, never an owned work. Never throws: a silent source gives an empty list. */
    List<DiscoveryCandidate> discover(EntityType entityType);

    /** What the people who like this one work also like, whoever owns it. Same promises as {@link #discover}; empty when the universe has no such signal. */
    default List<DiscoveryCandidate> likedWith(EntityType entityType, Entity work) {
        return List.of();
    }

    /**
     * What is close to this one work, from any signal of the universe: the first
     * sort of an account. The work may have no page in the catalog, and its source
     * ids come from the browser. Same promises as {@link #discover}.
     */
    default List<DiscoveryCandidate> closeTo(EntityType entityType, Entity work) {
        return likedWith(entityType, work);
    }
}
