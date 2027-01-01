package com.iozycore.videogame;

import com.iozycore.core.application.ShelfDetailsSource;
import com.iozycore.core.metadata.general.WikidataTitles;
import org.springframework.stereotype.Component;

import java.util.List;

/** The publisher, the consoles and the date of a video game, which IGDB gives by its id; Wikidata names it in French. */
@Component
public class VideoGameShelfDetails implements ShelfDetailsSource {

    @Override
    public String entityTypeCode() {
        return "VIDEO_GAME";
    }

    @Override
    public String sourceIdKey() {
        return "igdbId";
    }

    @Override
    public List<String> shelfKeys() {
        return List.of("publisher", "platforms", "releaseDate", WikidataTitles.FRENCH_TITLE);
    }
}
