package com.iozycore.videogame.igdb;

import com.iozycore.core.metadata.CategorySources;
import com.iozycore.core.metadata.MetadataSource;
import com.iozycore.core.metadata.general.BnfCodeTitles;
import com.iozycore.core.metadata.general.UpcItemDbCodeTitles;
import com.iozycore.core.metadata.general.WikidataTitles;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Stream;

/** IGDB finds the video games; the general sources give their French title and read their barcodes, without a key. */
@Component
public class VideoGameSources implements CategorySources {

    public static final MetadataSource IGDB = new MetadataSource("VIDEO_GAME", "IGDB", "IGDB");
    private static final List<MetadataSource> GENERAL = List.of(
            new MetadataSource("VIDEO_GAME", WikidataTitles.CODE, WikidataTitles.LABEL),
            new MetadataSource("VIDEO_GAME", BnfCodeTitles.CODE, BnfCodeTitles.LABEL),
            new MetadataSource("VIDEO_GAME", UpcItemDbCodeTitles.CODE, UpcItemDbCodeTitles.LABEL));

    private final boolean configured;
    private final boolean secretConfigured;

    public VideoGameSources(@Value("${igdb.client-id:}") String key,
                            @Value("${igdb.client-secret:}") String secret) {
        this.configured = !key.isBlank();
        this.secretConfigured = !secret.isBlank();
    }

    @Override
    public Optional<KnownWorkKeys> knownWorkKeys() {
        return Optional.of(new KnownWorkKeys("VIDEO_GAME", "igdbId", "releaseDate", true, "studio"));
    }

    @Override
    public String shopWords() {
        return "nintendo|switch|wii|[23]ds|game ?boy|game ?cube|play ?station|ps[1-5]|xbox|sega|video ?game|jeu vid[ée]o";
    }

    @Override
    public List<MetadataSource> sources() {
        return Stream.concat(configured ? Stream.of(IGDB) : Stream.empty(), GENERAL.stream()).toList();
    }

    @Override
    public Map<String, String> wikidataPaths() {
        return Map.of("igdbId", "p:P5794/pq:P9043");
    }

    /** IGDB needs both halves of its credentials. */
    @Override
    public Map<MetadataSource, Problem> problems() {
        return configured && secretConfigured ? Map.of() : Map.of(IGDB, Problem.KEY_MISSING);
    }
}
