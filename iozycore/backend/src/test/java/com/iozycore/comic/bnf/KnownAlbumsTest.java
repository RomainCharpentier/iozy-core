package com.iozycore.comic.bnf;

import com.iozycore.core.domain.shared.Barcodes;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.IntStream;

import static org.assertj.core.api.Assertions.assertThat;

class KnownAlbumsTest {

    private static final KnownAlbums ALBUMS = new KnownAlbums();

    @ParameterizedTest
    @CsvSource(delimiter = '|', value = {"Thorgal | 38", "Lucky Luke | 41", "Blueberry | 28", "Les Sisters | 20", "Spirou et Fantasio | 56",
            "Astérix | 41", "XIII | 30", "Lucky Luke (Dupuis) | 31", "La Jeunesse de Thorgal | 11"})
    void a_common_series_is_whole(String title, int atLeast) throws Exception {
        assertThat(works().valueStream().filter(work -> work.path("title").asString().equals(title)).toList()).singleElement()
                .satisfies(work -> assertThat(ALBUMS.of(work.path("id").asString())).hasSizeGreaterThanOrEqualTo(atLeast));
    }

    /** What the builder must never ship: a series without albums, a hole, a wrong code, or one code for two books. */
    @Test
    void every_shipped_series_is_whole_and_every_code_names_one_book() throws Exception {
        Set<String> codes = new HashSet<>();
        for (JsonNode work : works()) {
            String title = work.path("title").asString();
            List<ComicAlbum> albums = ALBUMS.of(work.path("id").asString());
            assertThat(albums).as(title).isNotEmpty();
            assertThat(albums).extracting(ComicAlbum::number).as(title)
                    .containsExactlyElementsOf(IntStream.rangeClosed(1, albums.get(albums.size() - 1).number()).boxed()
                            // Its 12th album is announced, and the next five are out.
                            .filter(number -> !(number == 12 && title.equals("La Complainte des landes perdues"))).toList());
            albums.forEach(album -> album.codes().forEach(code -> {
                assertThat(Barcodes.normalize(code)).as(title + " " + album).contains(code);
                assertThat(codes.add(code)).as(title + " " + album).isTrue();
            }));
        }
        assertThat(codes).hasSizeGreaterThan(7000);
    }

    @Test
    void the_checked_barcodes_stay_when_the_bnf_answers() {
        KnownAlbums shipped = new KnownAlbums(new ObjectMapper().readTree("""
                {"cb34307115f": {"title": "Thorgal", "albums": [{"number": 1, "title": "Un", "codes": ["9782803600001"]}, {"number": 2, "title": "Deux"}]}}
                """));

        assertThat(shipped.completing("cb34307115f", List.of(new ComicAlbum(1, "Un", List.of("9782803600002"), "1980", "Le Lombard", "cover"),
                new ComicAlbum(2, "Deux", List.of("9782803600003"), "1982", "Le Lombard", null))))
                .containsExactly(new ComicAlbum(1, "Un", List.of("9782803600001"), "1980", "Le Lombard", "cover"),
                        new ComicAlbum(2, "Deux", List.of("9782803600003"), "1982", "Le Lombard", null));
    }

    private static JsonNode works() throws Exception {
        return new ObjectMapper().readTree(KnownAlbumsTest.class.getResourceAsStream("/catalogue/known-works.json")).path("COMIC");
    }
}
