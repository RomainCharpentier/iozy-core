package com.iozycore.core.metadata.general;

import java.util.Optional;

/** A source that names any article from its barcode: a book, a game, a film, a disc. */
public interface CodeTitleSource {

    /** Its code among the sources of a category (see {@link com.iozycore.core.metadata.MetadataSource}). */
    String sourceCode();

    /**
     * @throws com.iozycore.core.metadata.SourceUnavailableException when the source did not answer
     */
    Optional<CodeTitle> titleOf(String code);

    /**
     * @param brand the maker when the source says it, else empty
     * @param exact true for the title alone, false for the words of a shop ("Mario Kart 8 Deluxe - Nintendo Switch Game")
     */
    record CodeTitle(String title, String brand, boolean exact) {
    }
}
