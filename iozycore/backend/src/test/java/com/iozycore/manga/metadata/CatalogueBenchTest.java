package com.iozycore.manga.metadata;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.io.InputStream;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import java.util.stream.IntStream;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * The common series, as the real sources listed them on 2026-12-31 (edition, number, ISBN, year, date):
 * a rule that loses a volume of One Piece or cuts an edition in two fails here.
 */
class CatalogueBenchTest {

    private static final JsonNode BENCH = read();

    private static JsonNode read() {
        try (InputStream file = CatalogueBenchTest.class.getResourceAsStream("/catalogue-bench/volumes.json")) {
            return new ObjectMapper().readTree(file);
        } catch (java.io.IOException e) {
            throw new java.io.UncheckedIOException(e);
        }
    }

    private static Map<String, List<Integer>> editionsOf(String series) {
        List<VolumeCandidate> recorded = new ArrayList<>();
        for (JsonNode line : BENCH.path(series)) {
            recorded.add(new VolumeCandidate(line.get(0).asString(), line.get(1).asInt(), null, series,
                    line.get(2).isNull() ? null : line.get(2).asString(),
                    line.get(3).isNull() ? null : line.get(3).asInt(),
                    line.get(4).isNull() ? null : line.get(4).asString()));
        }
        assertThat(recorded).isNotEmpty();
        return TomeSearchService.finaliser(recorded).stream().collect(Collectors.groupingBy(VolumeCandidate::edition,
                Collectors.mapping(VolumeCandidate::volumeNumber, Collectors.toList())));
    }

    @ParameterizedTest
    @CsvSource(delimiter = '|', value = {
            "l attaque des titans|Pika Édition|34",
            "fairy tail|Pika|63",
            "vinland saga|Kurokawa|29",
            "kingdom|Meian|77",
            "dandadan|Kazé / Crunchyroll|24",
            "my hero academia|Ki-oon|42",
            "frieren beyond journey s end|Ki-oon|15",
    })
    void the_plain_edition_is_whole(String series, String edition, int volumes) {
        assertThat(editionsOf(series).get(edition)).describedAs("%s: %s", series, editionsOf(series).keySet())
                .containsExactlyInAnyOrderElementsOf(IntStream.rangeClosed(1, volumes).boxed().toList());
    }

    @Test
    void no_volume_of_the_long_series_is_lost() {
        // Volume 21 is known as a limited edition only.
        assertThat(editionsOf("chainsaw man").get("Kazé / Crunchyroll")).hasSize(22).contains(23).doesNotContain(21);
        assertThat(editionsOf("one piece").get("Glénat")).hasSize(112);
        assertThat(editionsOf("naruto").get("Kana")).hasSize(71);
        assertThat(editionsOf("naruto").get("Édition Hokage")).hasSize(36);
    }

    @Test
    void a_side_series_or_a_special_edition_stays_apart() {
        assertThat(editionsOf("my hero academia")).containsKeys("Team Up Mission", "Smash");
        assertThat(editionsOf("kingdom")).containsKey("Deluxe Édition").doesNotContainKey("IDP home video music");
        assertThat(editionsOf("vinland saga")).doesNotContainKey("12-21");
    }
}
