package com.iozycore.core.metadata.catalog;

import com.iozycore.boardgame.bgg.BoardGameSources;
import com.iozycore.comic.bnf.ComicSources;
import com.iozycore.core.domain.catalog.EntityType;
import com.iozycore.core.metadata.MetadataCandidate;
import com.iozycore.manga.metadata.MangaSources;
import com.iozycore.videogame.igdb.VideoGameSources;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

/** What an installation knows with no key and no network. */
class KnownWorksTest {

    private static final KnownWorks WORKS = new KnownWorks(List.of(new MangaSources("", null), new VideoGameSources("", ""),
            new BoardGameSources(""), new ComicSources()));
    private static final EntityType BOARD_GAME = type("BOARD_GAME");
    private static final EntityType VIDEO_GAME = type("VIDEO_GAME");

    private static EntityType type(String code) {
        return new EntityType(UUID.randomUUID(), code, code, Set.of(), Set.of());
    }

    @Test
    void finds_a_common_work_by_its_french_or_its_original_title() {
        for (String query : List.of("aventuriers du rail", "ticket to ride")) {
            assertThat(WORKS.complete(BOARD_GAME, query, List.of())).anySatisfy(work -> assertThat(work.attributes())
                    .containsEntry("bggId", "9209").containsEntry("titleFrench", "Les Aventuriers du Rail")
                    .containsEntry("yearPublished", "2004"));
        }
        // The game of 2005 and the one of 2023, told apart by their dates.
        assertThat(WORKS.complete(VIDEO_GAME, "resident evil 4", List.of())).extracting(work -> work.attributes().get("releaseDate"))
                .contains("2005-01-11").hasSize(2);
        // No source finds these two by the name on their box.
        assertThat(WORKS.complete(VIDEO_GAME, "dragon quest viii l'odyssée du roi maudit", List.of())).singleElement().satisfies(work ->
                assertThat(work.attributes()).containsEntry("igdbId", "1819"));
        assertThat(WORKS.complete(BOARD_GAME, "blanc manger coco", List.of())).singleElement().satisfies(work ->
                assertThat(work.attributes()).containsEntry("bggId", "193328"));
        // By the name of the anime, when the French books bear another one.
        for (String query : List.of("ippo", "hajime no ippo")) {
            assertThat(WORKS.complete(type("MANGA"), query, List.of())).anySatisfy(work ->
                    assertThat(work.attributes()).containsEntry("malId", "7"));
        }
        assertThat(WORKS.complete(type("MANGA"), "gloutons et dragons", List.of())).singleElement().satisfies(work ->
                assertThat(work.attributes()).containsEntry("titleFrench", "Gloutons & Dragons"));
        assertThat(WORKS.complete(type("COMIC"), "boule et bill", List.of())).singleElement().satisfies(work ->
                assertThat(work.attributes()).containsKeys("bnfId", "startYear", "author"));
        assertThat(WORKS.complete(type("DVD"), "zelda", List.of())).isEmpty();
    }

    @Test
    void names_what_a_source_found_and_never_shows_it_twice() {
        MetadataCandidate found = new MetadataCandidate("BGG", "9209", "Ticket to Ride", "cover", Map.of("bggId", "9209"));
        List<MetadataCandidate> works = WORKS.complete(BOARD_GAME, "ticket to ride", List.of(found));
        assertThat(works.get(0)).returns("cover", MetadataCandidate::imageUrl).satisfies(work ->
                assertThat(work.attributes()).containsEntry("titleFrench", "Les Aventuriers du Rail"));
        assertThat(works).filteredOn(work -> "9209".equals(work.attributes().get("bggId"))).hasSize(1);
        // One work recognized by its barcode: nothing is added to it.
        assertThat(WORKS.complete(BOARD_GAME, "", List.of(found))).hasSize(1);
    }

    @Test
    void puts_the_work_of_this_very_name_first_and_keeps_the_order_of_the_others() {
        List<MetadataCandidate> found = List.of(new MetadataCandidate("BNF", "a", "Petite Louve", null, Map.of("bnfId", "a")),
                new MetadataCandidate("BNF", "b", "La Louve", null, Map.of("bnfId", "b")));
        assertThat(WORKS.complete(type("COMIC"), "louve", found)).extracting(MetadataCandidate::title)
                .startsWith("Louve", "Petite Louve", "La Louve");
    }

    @Test
    void the_shipped_file_has_its_works_each_named_once() throws Exception {
        JsonNode file = new ObjectMapper().readTree(getClass().getResourceAsStream("/catalogue/known-works.json"));
        int count = 0;
        for (JsonNode type : file) {
            Set<String> ids = new HashSet<>();
            for (JsonNode work : type) {
                assertThat(ids.add(work.path("id").asString())).as(work.toString()).isTrue();
                assertThat(work.path("title").asString()).isNotBlank();
                count++;
            }
        }
        assertThat(count).isGreaterThan(2650);
    }
}
