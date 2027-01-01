package com.iozycore.comic;

import com.iozycore.comic.bnf.BnfComics;
import com.iozycore.comic.bnf.ComicSources;
import com.iozycore.core.application.review.CatalogueCheck;
import com.iozycore.core.application.review.CatalogueCheck.Question;
import com.iozycore.core.domain.catalog.Entity;
import com.iozycore.core.domain.work.DefaultWorkElements;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import java.util.stream.IntStream;

/** A solid series: every album says who published it, and no number is missing between the first and the last. */
@Component
public class ComicCatalogueFacts implements CatalogueCheck.Facts {

    @Override
    public String entityTypeCode() {
        return ComicSources.COMIC;
    }

    @Override
    public Map<UUID, Map<Question, Boolean>> answersOf(List<Entity> works) {
        return works.stream().collect(Collectors.toMap(Entity::id, series -> {
            Set<Integer> numbers = series.variants().stream().map(album -> DefaultWorkElements.numberOf(album.attributes()))
                    .filter(Objects::nonNull).collect(Collectors.toSet());
            return Map.of(
                    // The BnF files a series under the title it is sold with in France.
                    Question.FRENCH_TITLE, series.attributes().get(BnfComics.ID) != null,
                    Question.COPY, !series.variants().isEmpty() && series.variants().stream().allMatch(album -> album.attributes().get("publisher") != null),
                    Question.TOTAL, !numbers.isEmpty() && IntStream.rangeClosed(1, numbers.stream().mapToInt(Integer::intValue).max().orElse(0)).allMatch(numbers::contains));
        }));
    }
}
