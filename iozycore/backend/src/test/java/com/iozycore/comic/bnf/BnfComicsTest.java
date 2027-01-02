package com.iozycore.comic.bnf;

import com.iozycore.core.domain.catalog.EntityType;
import com.iozycore.core.metadata.BarcodeLookup;
import com.iozycore.core.metadata.MetadataCandidate;
import com.iozycore.core.metadata.SourceUnavailableException;
import com.iozycore.core.metadata.general.BnfRecords.BnfRecord;
import com.iozycore.core.metadata.general.BnfRecords.Page;
import com.iozycore.core.testing.InMemoryEntityTypeRepository;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.ObjectMapper;

import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import static com.iozycore.comic.bnf.ComicSeriesTest.album;
import static com.iozycore.comic.bnf.ComicSeriesTest.set;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** What is asked to the BnF, and what comes out of its answers; no call leaves this test. */
class BnfComicsTest {

    private static final EntityType COMIC = EntityType.reconstitute(UUID.randomUUID(), "COMIC", "BD", Set.of(), Set.of());
    private static final BnfRecord THORGAL = set("34307115", "Thorgal", "", "Le Lombard", List.of("txt", "sti"), "", "Van Hamme", "Rosinski");
    private static final BnfRecord SAGA = set("47582587", "Blacksad et Thorgal", "", "Le Lombard", List.of("txt", "sti"), "", "Van Hamme");
    private static final BnfRecord FIRST = album("40000001", "34307115", 1, "La magicienne trahie", "1980", "9782803604036", "");
    private static final BnfRecord SECOND = album("40000007", "34307115", 2, "L'île des mers gelées", "1981", "", "");
    private static final BnfRecord POLINA = new BnfRecord("cb42000000x", "Polina", "", List.of("Vivès"), "Casterman", "2011", "9782203026131",
            "fre", "", null, "", "", false, "", List.of("txt", "sti"), "", List.of("805"), false, List.of());

    private final List<String> asked = new ArrayList<>();
    private boolean silent;
    private int total = 2;

    private final BnfComics comics = bnf("{}");

    private BnfComics bnf(String shipped) {
        return new BnfComics(new InMemoryEntityTypeRepository(COMIC), new KnownAlbums(new ObjectMapper().readTree(shipped))) {
            @Override
            Page ask(String query, int start) {
                asked.add(query);
                if (silent) {
                    throw new SourceUnavailableException("The BnF answered 429");
                }
                List<BnfRecord> found = query.contains("persistentid") || query.contains("\"ens\"")
                        ? query.contains("polina") || query.contains("cb42000000x") ? query.contains("persistentid") ? List.of(POLINA) : List.of() : query.contains("persistentid") ? List.of(THORGAL) : List.of(SAGA, THORGAL)
                        : query.contains("9782803604036") ? List.of(FIRST)
                        : query.contains("9782203026131") || query.contains("polina") ? List.of(POLINA)
                        : query.contains("thorgal") ? List.of(FIRST, SECOND) : List.of();
                return new Page(total, found);
            }

            @Override
            Map<String, String> covers(Collection<String> isbns) {
                return Map.of("9782803604036", "https://covers.openlibrary.org/b/id/1-L.jpg");
            }
        };
    }

    @Test
    void a_series_is_found_without_its_special_editions() {
        MetadataCandidate found = comics.search("Thorgal").get(0);

        assertThat(asked).hasSize(1).first().asString().contains("bib.title all \"thorgal\"").contains("bib.language any \"fre\"");
        assertThat(found.title()).isEqualTo("Thorgal");
        assertThat(found.attributes()).containsEntry("bnfId", THORGAL.id()).containsEntry("author", "Van Hamme, Rosinski");
        assertThat(found.volume()).isNull();
    }

    @Test
    void a_comic_told_in_one_album_is_found_too_and_is_its_first_volume() {
        assertThat(comics.search("Polina")).extracting(MetadataCandidate::title).containsExactly("Polina");
        assertThat(comics.albumsOf(POLINA.id())).singleElement().satisfies(album -> {
            assertThat(album.number()).isEqualTo(1);
            assertThat(album.codes()).containsExactly("9782203026131");
        });
    }

    @Test
    void the_albums_are_read_once_and_open_library_lends_the_covers_the_bnf_has_not() {
        List<ComicAlbum> albums = comics.albumsOf(THORGAL.id());
        int calls = asked.size();
        comics.albumsOf(THORGAL.id());

        assertThat(asked).hasSize(calls);
        assertThat(albums).extracting(ComicAlbum::number).containsExactly(1, 2);
        assertThat(albums.get(0).coverUrl()).contains("openlibrary");
        assertThat(albums.get(1).coverUrl()).contains("catalogue.bnf.fr");
        assertThat(comics.details(Map.of("bnfId", THORGAL.id()))).containsEntry("publisher", "Le Lombard").containsKey("coverImageUrl");
    }

    @Test
    void a_common_title_is_asked_again_with_its_authors() {
        total = 5000;
        comics.albumsOf(THORGAL.id());
        assertThat(asked).anyMatch(query -> query.contains("bib.author any") && query.contains("Rosinski"));
        assertThat(asked.size()).isLessThan(12);
    }

    @Test
    void the_albums_of_the_authors_who_came_later_are_read_too() {
        // 291 printings for Spirou: asked with the authors of the first albums, those of Fournier were lost.
        total = 291;
        comics.albumsOf(THORGAL.id());
        assertThat(asked).noneMatch(query -> query.contains("bib.author"));
    }

    @Test
    void a_barcode_names_the_series_and_the_album() {
        MetadataCandidate found = comics.lookup("9782803604036").orElseThrow();
        assertThat(found.title()).isEqualTo("Thorgal");
        assertThat(found.externalId()).isEqualTo(THORGAL.id());
        assertThat(found.volume().number()).isEqualTo(1);
        assertThat(found.volume().edition()).isNull();

        assertThat(comics.lookup("9782203026131").orElseThrow().volume().number()).isEqualTo(1);
    }

    @Test
    void an_unknown_code_is_not_a_silent_source() {
        assertThat(comics.lookupDetailed("9782505006244")).isEqualTo(BarcodeLookup.absent());
        silent = true;
        assertThat(comics.lookupDetailed("9782505006244")).isEqualTo(BarcodeLookup.unavailable());
        assertThatThrownBy(() -> comics.search("Thorgal")).isInstanceOf(SourceUnavailableException.class);
        assertThatThrownBy(() -> comics.albumsOf(THORGAL.id())).isInstanceOf(SourceUnavailableException.class);
    }

    @Test
    void the_shipped_albums_complete_the_bnf_and_replace_it_when_it_is_silent() {
        BnfComics comics = bnf("""
            {"cb34309999x": {"title": "Blacksad", "author": "Juan Díaz Canales", "startYear": "2000", "albums": [
              {"number": 1, "title": "Quelque part entre les ombres", "codes": ["9782205049657"], "year": "2000", "publisher": "Dargaud"}]},
             "cb34307115x": {"title": "Thorgal", "albums": [{"number": 2, "title": "L'île des mers gelées", "codes": ["9782803604043"]}, {"number": 3, "title": "Les trois vieillards"}]}}""");

        assertThat(comics.lookup("9782205049657").orElseThrow()).satisfies(book -> {
            assertThat(book.title()).isEqualTo("Blacksad");
            assertThat(book.attributes()).containsEntry("bnfId", "cb34309999x").containsEntry("author", "Juan Díaz Canales");
            assertThat(book.volume().number()).isEqualTo(1);
        });
        assertThat(asked).as("a shipped barcode asks nobody").isEmpty();
        assertThat(comics.known(THORGAL.id()).orElseThrow()).hasSize(2);

        // Number 2 keeps the title of the BnF and takes the barcode it does not give; number 3 is added.
        List<ComicAlbum> albums = comics.albumsOf(THORGAL.id());
        assertThat(albums).extracting(ComicAlbum::title).containsExactly("La magicienne trahie", "L'île des mers gelées", "Les trois vieillards");
        assertThat(albums.get(1).codes()).containsExactly("9782803604043");
        silent = true;
        assertThat(comics.albumsOf("cb34309999x")).hasSize(1);
    }

    @Test
    void a_series_found_bears_the_shipped_year() {
        assertThat(bnf("{\"cb34307115x\": {\"title\": \"Thorgal\", \"startYear\": \"1977\", \"albums\": []}}").search("Thorgal").getFirst().attributes())
                .containsEntry("startYear", "1977");
    }

    @Test
    void a_series_found_shows_the_first_cover_its_shipped_albums_have() {
        BnfComics comics = bnf("""
            {"cb34307115x": {"title": "Thorgal", "albums": [{"number": 1}, {"number": 2, "cover": "two"}, {"number": 3, "cover": "three"}]}}""");

        assertThat(comics.covers(List.of(Map.<String, Object>of("bnfId", "cb34307115x"), Map.<String, Object>of("bnfId", "cb00000000x"))))
                .isEqualTo(Map.of("cb34307115x", "two"));
        assertThat(asked).isEmpty();
    }

    @Test
    void an_album_the_bnf_numbers_wrong_keeps_the_shipped_number() {
        BnfComics comics = bnf("""
            {"cb34307115x": {"title": "Thorgal", "albums": [{"number": 1, "title": "L'île des mers gelées"}, {"number": 2, "title": "Les trois vieillards"}]}}""");

        assertThat(comics.albumsOf(THORGAL.id())).extracting(ComicAlbum::title).containsExactly("L'île des mers gelées", "Les trois vieillards");
    }

    @Test
    void a_whole_list_takes_nothing_from_the_bnf() {
        BnfComics comics = bnf("""
            {"cb34307115x": {"title": "Thorgal", "whole": true, "albums": [{"number": 1, "title": "L'île des mers gelées"}]}}""");

        assertThat(comics.albumsOf(THORGAL.id())).extracting(ComicAlbum::title).containsExactly("L'île des mers gelées");
    }

    @Test
    void an_id_that_is_not_one_is_never_asked() {
        assertThat(comics.albumsOf("cb1\" or bib.title any \"x")).isEmpty();
        assertThat(comics.details(Map.of("bnfId", "cb1"))).isEmpty();
        assertThat(asked).isEmpty();
    }
}
