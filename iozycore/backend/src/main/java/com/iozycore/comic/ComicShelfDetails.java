package com.iozycore.comic;

import com.iozycore.comic.bnf.BnfComics;
import com.iozycore.comic.bnf.ComicSources;
import com.iozycore.core.application.ShelfDetailsSource;
import org.springframework.stereotype.Component;

import java.util.List;

/** The cover of a series, which is the one of its first album, and its publisher. */
@Component
public class ComicShelfDetails implements ShelfDetailsSource {

    @Override
    public String entityTypeCode() {
        return ComicSources.COMIC;
    }

    @Override
    public String sourceIdKey() {
        return BnfComics.ID;
    }

    @Override
    public List<String> shelfKeys() {
        return List.of("coverImageUrl", "publisher");
    }
}
