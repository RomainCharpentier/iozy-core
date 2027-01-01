package com.iozycore.manga;

import com.iozycore.core.application.review.CatalogueCheck;
import com.iozycore.core.application.review.CatalogueCheck.Question;
import com.iozycore.core.domain.catalog.Entity;
import com.iozycore.core.domain.catalog.Variant;
import com.iozycore.manga.domain.MangaEdition;
import com.iozycore.manga.domain.MangaEditionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

/** A solid series: every volume belongs to an edition, and the total of each of these editions is known. */
@Component
@RequiredArgsConstructor
public class MangaCatalogueFacts implements CatalogueCheck.Facts {

    private final MangaEditionRepository editions;

    @Override
    public String entityTypeCode() {
        return "MANGA";
    }

    @Override
    public Map<UUID, Map<Question, Boolean>> answersOf(List<Entity> works) {
        Set<UUID> withTotal = editions.findByEntityIdIn(works.stream().map(Entity::id).toList()).stream()
                .filter(edition -> edition.totalVolumes() != null).map(MangaEdition::id).collect(Collectors.toSet());
        return works.stream().filter(work -> !work.variants().isEmpty()).collect(Collectors.toMap(Entity::id, work -> {
            Set<UUID> used = new HashSet<>();
            work.variants().stream().map(Variant::mangaEditionId).filter(Objects::nonNull).forEach(used::add);
            return Map.of(Question.COPY, work.variants().stream().allMatch(volume -> volume.mangaEditionId() != null),
                    Question.TOTAL, !used.isEmpty() && withTotal.containsAll(used));
        }));
    }
}
