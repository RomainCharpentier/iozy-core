package com.iozycore.comic.bnf;

import com.iozycore.core.metadata.CategorySources;
import com.iozycore.core.metadata.MetadataSource;
import com.iozycore.core.metadata.general.BnfCodeTitles;
import com.iozycore.core.metadata.general.OpenLibraryImages;
import org.springframework.stereotype.Component;

import java.util.List;

/** The BnF knows the series, the albums and their barcodes; Open Library adds covers. No key. */
@Component
public class ComicSources implements CategorySources {

    public static final String COMIC = "COMIC";
    public static final MetadataSource BNF = new MetadataSource(COMIC, BnfCodeTitles.CODE, BnfCodeTitles.LABEL);
    public static final MetadataSource OPEN_LIBRARY = new MetadataSource(COMIC, OpenLibraryImages.CODE, OpenLibraryImages.LABEL);

    @Override
    public List<MetadataSource> sources() {
        return List.of(BNF, OPEN_LIBRARY);
    }

    @Override
    public boolean lendsItsSources() {
        return false;
    }

    /** The BnF forgets the number of some albums. */
    @Override
    public boolean takesLists() {
        return true;
    }
}
