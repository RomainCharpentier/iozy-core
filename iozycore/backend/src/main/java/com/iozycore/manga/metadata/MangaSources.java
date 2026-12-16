package com.iozycore.manga.metadata;

import com.iozycore.core.metadata.CategorySources;
import com.iozycore.core.metadata.MetadataSource;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Set;
import java.util.stream.Stream;

/** The sources of the mangas: the series first, then the French volumes. */
@Component
public class MangaSources implements CategorySources {

    public static final MetadataSource ANILIST = new MetadataSource("MANGA", "ANILIST", "AniList");
    public static final MetadataSource JIKAN = new MetadataSource("MANGA", "JIKAN", "Jikan");
    public static final MetadataSource MYANIMELIST = new MetadataSource("MANGA", "MYANIMELIST", "MyAnimeList");
    public static final MetadataSource BNF = new MetadataSource("MANGA", "BNF", "BnF");
    public static final MetadataSource GOOGLE_BOOKS = new MetadataSource("MANGA", "GOOGLE_BOOKS", "Google Books");
    public static final MetadataSource OPEN_LIBRARY = new MetadataSource("MANGA", "OPEN_LIBRARY", "Open Library");

    /** The ones that list the French volumes; the others describe the series. */
    static final Set<String> VOLUME_CODES = Set.of(BNF.code(), GOOGLE_BOOKS.code(), OPEN_LIBRARY.code());

    private final boolean myAnimeListConfigured;

    public MangaSources(@Value("${mal.client-id:}") String malClientId) {
        this.myAnimeListConfigured = !malClientId.isBlank();
    }

    @Override
    public List<MetadataSource> sources() {
        return Stream.of(ANILIST, JIKAN, MYANIMELIST, BNF, GOOGLE_BOOKS, OPEN_LIBRARY)
                .filter(source -> source != MYANIMELIST || myAnimeListConfigured)
                .toList();
    }
}
