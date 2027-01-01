package com.iozycore.manga;

import com.iozycore.core.application.ShelfDetailsSource;
import com.iozycore.core.metadata.general.WikidataTitles;
import org.springframework.stereotype.Component;

import java.util.List;

/** What a series needs on its shelf: the title it is sold under in France. */
@Component
public class MangaShelfDetails implements ShelfDetailsSource {

    @Override
    public String entityTypeCode() {
        return "MANGA";
    }

    @Override
    public String sourceIdKey() {
        return "malId";
    }

    @Override
    public List<String> shelfKeys() {
        return List.of(WikidataTitles.FRENCH_TITLE);
    }
}
