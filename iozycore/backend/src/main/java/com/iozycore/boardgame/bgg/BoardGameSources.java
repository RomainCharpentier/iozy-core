package com.iozycore.boardgame.bgg;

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

/** BoardGameGeek finds the board games; the general sources give their French title and read their barcodes, without a key. */
@Component
public class BoardGameSources implements CategorySources {

    public static final MetadataSource BGG = new MetadataSource("BOARD_GAME", "BGG", "BoardGameGeek");
    private static final List<MetadataSource> GENERAL = List.of(
            new MetadataSource("BOARD_GAME", WikidataTitles.CODE, WikidataTitles.LABEL),
            new MetadataSource("BOARD_GAME", BnfCodeTitles.CODE, BnfCodeTitles.LABEL),
            new MetadataSource("BOARD_GAME", UpcItemDbCodeTitles.CODE, UpcItemDbCodeTitles.LABEL));

    private final boolean configured;

    public BoardGameSources(@Value("${bgg.application-token:}") String key) {
        this.configured = !key.isBlank();
    }

    @Override
    public Optional<KnownWorkKeys> knownWorkKeys() {
        return Optional.of(new KnownWorkKeys("BOARD_GAME", "bggId", "yearPublished", false, "designers"));
    }

    @Override
    public String shopWords() {
        return "board ?game|card ?game|dice ?game|party ?game|jeux? de (?:soci[ée]t[ée]|cartes|plateau|d[ée]s)|brettspiel";
    }

    @Override
    public List<MetadataSource> sources() {
        return Stream.concat(configured ? Stream.of(BGG) : Stream.empty(), GENERAL.stream()).toList();
    }

    @Override
    public Map<String, String> wikidataPaths() {
        return Map.of("bggId", "wdt:P2339");
    }

    @Override
    public Map<MetadataSource, Problem> problems() {
        return configured ? Map.of() : Map.of(BGG, Problem.KEY_MISSING);
    }
}
