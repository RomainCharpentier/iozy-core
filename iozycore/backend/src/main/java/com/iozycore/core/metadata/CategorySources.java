package com.iozycore.core.metadata;

import com.iozycore.core.domain.catalog.EntityType;

import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * Extension point: the sources of one universe, in the order they are asked.
 * A source without its key is left out: a switch for it would do nothing.
 */
public interface CategorySources {

    List<MetadataSource> sources();

    /**
     * Where Wikidata keeps the ids of this universe, by attribute key: {@code {"bggId": "wdt:P2339"}}. It gives
     * the French titles (see {@link com.iozycore.core.metadata.general.WikidataTitles}).
     */
    default Map<String, String> wikidataPaths() {
        return Map.of();
    }

    /** Under which attributes this universe keeps what the shipped works say (see catalog.KnownWorks). */
    record KnownWorkKeys(String typeCode, String id, String date, boolean wholeDate, String author) {
    }

    default Optional<KnownWorkKeys> knownWorkKeys() {
        return Optional.empty();
    }

    /** A general source may be asked about this category: one of the universes lists it, and it is not switched off. */
    static boolean feeds(List<CategorySources> universes, String code, EntityType type) {
        return universes.stream().flatMap(universe -> universe.sources().stream())
                .anyMatch(source -> source.code().equals(code) && source.feeds(type));
    }

    /** What is wrong with a source: its key is not set, or it has spent its quota. */
    enum Problem { KEY_MISSING, QUOTA_REACHED }

    /** The sources with a known problem, also those left out of {@link #sources}. No source is called to know it. */
    default Map<MetadataSource, Problem> problems() {
        return Map.of();
    }
}
