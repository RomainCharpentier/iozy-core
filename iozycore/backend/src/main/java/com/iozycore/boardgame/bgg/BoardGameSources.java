package com.iozycore.boardgame.bgg;

import com.iozycore.core.metadata.CategorySources;
import com.iozycore.core.metadata.MetadataSource;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Map;

/** The only source of the board games. */
@Component
public class BoardGameSources implements CategorySources {

    public static final MetadataSource BGG = new MetadataSource("BOARD_GAME", "BGG", "BoardGameGeek");

    private final boolean configured;

    public BoardGameSources(@Value("${bgg.application-token:}") String key) {
        this.configured = !key.isBlank();
    }

    @Override
    public List<MetadataSource> sources() {
        return configured ? List.of(BGG) : List.of();
    }

    @Override
    public Map<MetadataSource, Problem> problems() {
        return configured ? Map.of() : Map.of(BGG, Problem.KEY_MISSING);
    }
}
