package com.iozycore.core.metadata.catalog;

import com.iozycore.boardgame.bgg.BoardGameSources;
import com.iozycore.core.domain.catalog.EntityType;
import com.iozycore.core.metadata.MetadataCandidate;
import com.iozycore.manga.metadata.KnownVolumes;
import com.iozycore.manga.metadata.MangaSources;
import com.iozycore.manga.metadata.VolumeCandidate;
import com.iozycore.videogame.igdb.VideoGameSources;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.IntStream;

import static org.assertj.core.api.Assertions.assertThat;

/** What an installation knows with no key and no network. */
class KnownWorksTest {

    private static final KnownWorks WORKS = new KnownWorks(List.of(new MangaSources("", null), new VideoGameSources("", ""),
            new BoardGameSources("")));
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
        assertThat(WORKS.complete(VIDEO_GAME, "resident evil 4", List.of())).singleElement().satisfies(work ->
                assertThat(work.attributes()).containsEntry("releaseDate", "2005-01-11"));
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
    void the_shipped_file_has_five_hundred_works_each_named_once() throws Exception {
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
        assertThat(count).isGreaterThan(500);
    }

    @Test
    void the_volumes_of_a_common_series_are_there_and_a_book_is_recognized() {
        KnownVolumes volumes = new KnownVolumes();
        List<VolumeCandidate> ajin = volumes.searchVolumes("Ajin", "", List.of());
        assertThat(ajin).filteredOn(volume -> "Glénat".equals(volume.edition())).extracting(VolumeCandidate::volumeNumber)
                .containsExactlyInAnyOrderElementsOf(IntStream.rangeClosed(1, 17).boxed().toList());
        VolumeCandidate third = ajin.stream().filter(volume -> volume.volumeNumber() == 3).findFirst().orElseThrow();
        assertThat(volumes.lookup(third.isbn())).get().satisfies(book -> {
            assertThat(book.title()).isEqualTo("Ajin");
            assertThat(book.volume().number()).isEqualTo(3);
        });
        assertThat(volumes.lookupDetailed("9780000000002").knownAbsent()).isTrue();
        assertThat(volumes.searchVolumes("Ajin Gaiden", "", List.of())).isEmpty();
    }
}
