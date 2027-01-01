package com.iozycore.boardgame;

import com.iozycore.core.application.ShelfDetailsSource;
import com.iozycore.core.metadata.general.WikidataTitles;
import org.springframework.stereotype.Component;

import java.util.List;

/** The publisher and the year of a board game, which BoardGameGeek gives by its id; Wikidata names it in French. */
@Component
public class BoardGameShelfDetails implements ShelfDetailsSource {

    @Override
    public String entityTypeCode() {
        return "BOARD_GAME";
    }

    @Override
    public String sourceIdKey() {
        return "bggId";
    }

    @Override
    public List<String> shelfKeys() {
        return List.of("publisher", "yearPublished", WikidataTitles.FRENCH_TITLE);
    }
}
