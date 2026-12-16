package com.iozycore.videogame.igdb;

import com.iozycore.core.metadata.CategorySources;
import com.iozycore.core.metadata.MetadataSource;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.util.List;

/** The only source of the video games. */
@Component
public class VideoGameSources implements CategorySources {

    public static final MetadataSource IGDB = new MetadataSource("VIDEO_GAME", "IGDB", "IGDB");

    private final boolean configured;

    public VideoGameSources(@Value("${igdb.client-id:}") String key) {
        this.configured = !key.isBlank();
    }

    @Override
    public List<MetadataSource> sources() {
        return configured ? List.of(IGDB) : List.of();
    }
}
