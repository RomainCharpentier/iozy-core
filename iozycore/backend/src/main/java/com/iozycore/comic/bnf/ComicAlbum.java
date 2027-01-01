package com.iozycore.comic.bnf;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * One album of a series as it was sold.
 *
 * @param number   its number; 1 for an album that is alone
 * @param title    its own title, empty when it only has a number
 * @param codes    the barcodes of its printings, the last one first
 * @param year     the year it came out, or empty
 * @param coverUrl or null
 */
public record ComicAlbum(int number, String title, List<String> codes, String year, String publisher, String coverUrl) {

    public ComicAlbum withCover(String url) {
        return new ComicAlbum(number, title, codes, year, publisher, url);
    }

    /** What the catalogue keeps of it, under the keys every volume uses. */
    public Map<String, Object> attributes() {
        Map<String, Object> kept = new HashMap<>(Map.of("volumeNumber", number, "title", title, "barcode", codes.isEmpty() ? "" : codes.get(0),
                "releaseDate", year, "publisher", publisher));
        kept.values().removeIf(""::equals);
        if (coverUrl != null) {
            kept.put("coverImageUrl", coverUrl);
        }
        return kept;
    }
}
