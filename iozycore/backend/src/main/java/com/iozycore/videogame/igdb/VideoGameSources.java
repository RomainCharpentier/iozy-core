package com.iozycore.videogame.igdb;

import com.iozycore.core.metadata.CategorySources;
import com.iozycore.core.metadata.MetadataSource;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Map;

/** The only source of the video games. */
@Component
public class VideoGameSources implements CategorySources {

    public static final MetadataSource IGDB = new MetadataSource("VIDEO_GAME", "IGDB", "IGDB");

    private final boolean configured;
    private final boolean secretConfigured;

    public VideoGameSources(@Value("${igdb.client-id:}") String key,
                            @Value("${igdb.client-secret:}") String secret) {
        this.configured = !key.isBlank();
        this.secretConfigured = !secret.isBlank();
    }

    @Override
    public List<MetadataSource> sources() {
        return configured ? List.of(IGDB) : List.of();
    }

    /** IGDB needs both halves of its credentials. */
    @Override
    public Map<MetadataSource, Problem> problems() {
        return configured && secretConfigured ? Map.of() : Map.of(IGDB, Problem.KEY_MISSING);
    }
}
