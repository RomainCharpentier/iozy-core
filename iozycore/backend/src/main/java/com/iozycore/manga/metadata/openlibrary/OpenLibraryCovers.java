package com.iozycore.manga.metadata.openlibrary;

import com.iozycore.core.domain.catalog.EntityType;
import com.iozycore.core.metadata.SourceUnavailableException;
import com.iozycore.core.metadata.general.OpenLibraryImages;
import com.iozycore.manga.metadata.CoversByIsbn;
import com.iozycore.manga.metadata.MangaSources;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.util.Collection;
import java.util.Map;

/** Open Library often has the old printings whose BnF image is dead. One request for all the ISBNs. */
@Component
@Slf4j
public class OpenLibraryCovers implements CoversByIsbn {

    @Override
    public Map<String, String> coversOf(EntityType entityType, Collection<String> isbns) {
        if (!MangaSources.OPEN_LIBRARY.feeds(entityType)) {
            return Map.of();
        }
        try {
            return OpenLibraryImages.coversOf(isbns);
        } catch (SourceUnavailableException e) {
            log.warn("No cover for {} ISBNs: {}", isbns.size(), e.getMessage());
            return Map.of();
        }
    }
}
