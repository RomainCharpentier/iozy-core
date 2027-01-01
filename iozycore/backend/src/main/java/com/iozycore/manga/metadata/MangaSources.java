package com.iozycore.manga.metadata;

import com.iozycore.core.metadata.CategorySources;
import com.iozycore.core.metadata.MetadataSource;
import com.iozycore.manga.metadata.googlebooks.GoogleBooksHttpClient;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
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
    private final GoogleBooksHttpClient googleBooks;

    public MangaSources(@Value("${mal.client-id:}") String malClientId, GoogleBooksHttpClient googleBooks) {
        this.myAnimeListConfigured = !malClientId.isBlank();
        this.googleBooks = googleBooks;
    }

    @Override
    public Optional<KnownWorkKeys> knownWorkKeys() {
        return Optional.of(new KnownWorkKeys("MANGA", "malId", "startYear", false, "mangaka"));
    }

    /** They read a book as the volume of a series, and its author as a mangaka. */
    @Override
    public boolean lendsItsSources() {
        return false;
    }

    @Override
    public List<MetadataSource> sources() {
        return Stream.of(ANILIST, JIKAN, MYANIMELIST, BNF, GOOGLE_BOOKS, OPEN_LIBRARY)
                .filter(source -> source != MYANIMELIST || myAnimeListConfigured)
                .toList();
    }

    /** Google Books still answers without a key, but on a quota shared with everyone. */
    @Override
    public Map<MetadataSource, Problem> problems() {
        Map<MetadataSource, Problem> problems = new HashMap<>();
        if (!myAnimeListConfigured) {
            problems.put(MYANIMELIST, Problem.KEY_MISSING);
        }
        if (googleBooks.isQuotaLikelyExhausted()) {
            problems.put(GOOGLE_BOOKS, Problem.QUOTA_REACHED);
        } else if (!googleBooks.hasKey()) {
            problems.put(GOOGLE_BOOKS, Problem.KEY_MISSING);
        }
        return problems;
    }
}
