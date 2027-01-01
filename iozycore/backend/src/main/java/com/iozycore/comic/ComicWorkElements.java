package com.iozycore.comic;

import com.iozycore.comic.bnf.ComicSources;
import com.iozycore.core.application.work.WorkElementsSource;
import com.iozycore.core.domain.catalog.EntityType;
import com.iozycore.core.domain.catalog.Variant;
import com.iozycore.core.domain.work.DefaultWorkElements;
import com.iozycore.core.domain.work.WorkElement;
import com.iozycore.core.domain.work.WorkElements;
import com.iozycore.core.domain.work.WorkElementsContext;
import org.springframework.stereotype.Component;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/** The albums of a series, each with its own title: "Tome 3 · Âme rouge". */
@Component
public class ComicWorkElements implements WorkElementsSource {

    @Override
    public boolean supports(EntityType entityType) {
        return ComicSources.COMIC.equals(entityType.code());
    }

    @Override
    public List<WorkElements> elementsOf(WorkElementsContext context) {
        Map<UUID, String> titles = new HashMap<>();
        context.works().stream().flatMap(series -> series.variants().stream()).forEach(album -> {
            if (album.attributes().get("title") instanceof String title && !title.isBlank()) {
                titles.put(album.id(), title);
            }
        });
        return DefaultWorkElements.of(context).stream().map(series -> new WorkElements(series.entityId(), series.elements().stream()
                .map(album -> titles.containsKey(album.variantId()) ? named(album, titles.get(album.variantId())) : album).toList(),
                series.totalCount(), series.origin(), series.editions(), series.edition())).toList();
    }

    private static WorkElement named(WorkElement album, String title) {
        return new WorkElement(album.key(), album.label() + " · " + title, album.number(), album.coverImageUrl(), album.state(),
                album.releaseDate(), album.variantId(), album.ownershipId(), album.optional(), album.linkedEntityId());
    }
}
