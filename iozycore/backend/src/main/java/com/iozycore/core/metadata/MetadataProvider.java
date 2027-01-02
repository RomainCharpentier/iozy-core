package com.iozycore.core.metadata;

import com.iozycore.core.domain.catalog.EntityType;

import java.util.List;
import java.util.Map;

/**
 * A MetadataProvider knows how to query one precise external source
 * (Jikan, BGG, IGDB later) and only answers for the EntityTypes
 * that it covers. MetadataSearchService routes the search to the competent
 * provider(s) without knowing their implementation details.
 */
public interface MetadataProvider {

    boolean supports(EntityType entityType);

    /**
     * @throws SourceUnavailableException when the source did not answer: the others still do, and the silence is
     *                                    not remembered as "no such work" (see MetadataSearchService)
     */
    List<MetadataCandidate> search(String query);

    /**
     * True if this source catalogs the works under their ORIGINAL title
     * (Japanese/English/romaji for a manga), like Jikan/MyAnimeList - the
     * common case, hence this default.
     * <p>
     * Used for one thing only (see FrenchTitleService.namesAnotherKnownWork):
     * recognizing that a French title found by the author name alone is
     * in fact the title of ANOTHER work by this author. The reasoning
     * relies entirely on the fact that a French translation does NOT exist
     * in the queried catalog - a provider that, on the contrary, searches
     * by French title (see GoogleBooksTitleSearchProvider)
     * would make the right answers get discarded, and must answer false.
     */
    default boolean catalogsOriginalTitles() {
        return true;
    }

    /**
     * What only a second call to this source knows about ONE work it already
     * identified: the cover, the number of players, the designers. Some
     * sources (BGG) give almost nothing at search time, and asking for the
     * details of every result would cost one call per result and per keystroke.
     * This is asked once, for the work being added or opened.
     *
     * <p>The source finds its own id in {@code attributes} ("bggId" for BGG).
     * The keys returned are attribute keys, the cover under
     * {@code coverImageUrl}. The default has nothing more to say: the search
     * result is already complete.
     *
     * @return the details, empty when the id is not there or the source has no more
     * @throws SourceUnavailableException when the source did not answer
     */
    default Map<String, Object> details(Map<String, Object> attributes) {
        return Map.of();
    }

    /**
     * The covers of works found without one, asked all at once: BGG gives none with its search, and a work only the
     * shipped list knows has none either.
     *
     * @return by the id of the work at this source; empty by default
     */
    default Map<String, String> covers(List<Map<String, Object>> works) {
        return Map.of();
    }

    /** False for a source that only completes the works of the others: alone, it makes nothing to search. */
    default boolean findsWorks() {
        return true;
    }

    /**
     * Adds what this source knows to the works found by the others. Must never throw for a network outage.
     *
     * @param query what was searched; empty for one work recognized by its barcode
     */
    default List<MetadataCandidate> complete(EntityType entityType, String query, List<MetadataCandidate> found) {
        return found;
    }
}
