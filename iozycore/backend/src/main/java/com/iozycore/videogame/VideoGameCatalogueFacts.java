package com.iozycore.videogame;

import com.iozycore.core.application.review.CatalogueCheck;
import com.iozycore.core.application.review.CatalogueCheck.Question;
import com.iozycore.core.domain.catalog.Entity;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

/** A solid game: its consoles are known, so the copy can say which one it is for. */
@Component
public class VideoGameCatalogueFacts implements CatalogueCheck.Facts {

    @Override
    public String entityTypeCode() {
        return "VIDEO_GAME";
    }

    @Override
    public Map<UUID, Map<Question, Boolean>> answersOf(List<Entity> works) {
        return works.stream().collect(Collectors.toMap(Entity::id, work -> Map.of(Question.COPY,
                work.attributes().get("platforms") instanceof String consoles && !consoles.isBlank())));
    }
}
