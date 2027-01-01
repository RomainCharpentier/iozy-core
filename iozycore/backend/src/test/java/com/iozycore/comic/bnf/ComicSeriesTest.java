package com.iozycore.comic.bnf;

import com.iozycore.core.metadata.general.BnfRecords.BnfRecord;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;

/** The BnF has one record per publisher of a series and one per printing of an album: one series comes out, numbered once. */
class ComicSeriesTest {

    private static final List<String> DRAWN = List.of("txt", "sti");

    static BnfRecord set(String id, String title, String subtitle, String publisher, List<String> content, String original, String... authors) {
        return new BnfRecord("cb" + id + "x", title, "", List.of(authors), publisher, "1980", "", "fre", "", null, "", "", true,
                subtitle, content, original, List.of(), false, List.of());
    }

    static BnfRecord album(String id, String set, int number, String title, String year, String code, String statement) {
        return new BnfRecord("cb" + id + "x", title, "", List.of("Van Hamme"), "Le Lombard", year, code, "fre", "Thorgal", number, set,
                statement, false, "", DRAWN, "", List.of("805"), id.endsWith("7"), List.of());
    }

    private static final ComicSeries THORGAL = ComicSeries.among(List.of(
            set("34307115", "Thorgal", "", "Éd. du Lombard", DRAWN, "", "Van Hamme", "Rosinski"),
            set("10000001", "Les aventures de Thorgal", "", "Le Lombard", DRAWN, "", "Van Hamme"))).get(0);

    @Test
    void the_records_of_one_series_are_one_series() {
        List<ComicSeries> found = ComicSeries.among(List.of(
                set("1", "Une aventure d'Astérix", "", "Dargaud", DRAWN, "", "Goscinny", "Uderzo"),
                set("2", "Astérix", "", "hachette", DRAWN, "", "Uderzo"),
                set("3", "Astérix", "roman", "Hachette", DRAWN, "", "Uderzo"),
                set("4", "Astérix", "", "Le Livre de poche", List.of("txt"), "", "Uderzo"),
                set("5", "Astérix", "", "Altaya", DRAWN, "", "Uderzo"),
                set("6", "Astérix", "", "Quelqu'un d'autre", DRAWN, "", "Autre auteur"),
                set("7", "Naruto", "", "Kana", DRAWN, "jpn", "Kishimoto")));

        assertThat(found).extracting(ComicSeries::title).containsExactly("Astérix", "Astérix");
        assertThat(found.get(0).records()).extracting(BnfRecord::id).containsExactly("cb1x", "cb2x");
        assertThat(found.get(0).publisher()).isEqualTo("Dargaud");
        assertThat(found.get(0).authors()).containsExactly("Goscinny", "Uderzo");
    }

    @Test
    void an_album_keeps_its_last_barcode_its_first_year_and_the_cover_of_any_printing() {
        List<ComicAlbum> albums = THORGAL.albums(List.of(
                album("1", "34307115", 1, "La magicienne trahie", "1980", "", ""),
                album("27", "34307115", 1, "La Magicienne trahie", "2015", "9782803635092", ""),
                album("3", "34307115", 1, "La magicienne trahie", "2020", "9782803676101", ""),
                album("4", "34307115", 1, "Autre chose", "2021", "9782803600000", "")));

        assertThat(albums).singleElement().isEqualTo(new ComicAlbum(1, "La magicienne trahie", List.of("9782803676101", "9782803635092"),
                "1980", "Le Lombard", "https://catalogue.bnf.fr/couverture?&appName=NE&idArk=ark:/12148/cb27x&couverture=1"));
        assertThat(albums.get(0).attributes()).containsEntry("volumeNumber", 1).containsEntry("barcode", "9782803676101")
                .containsEntry("releaseDate", "1980").containsKey("coverImageUrl");
    }

    @Test
    void another_record_fills_the_holes_only_when_it_numbers_the_albums_the_same_way() {
        List<BnfRecord> main = List.of(album("1", "34307115", 1, "Un", "1980", "", ""), album("2", "34307115", 2, "Deux", "1981", "", ""),
                album("3", "34307115", 4, "Quatre", "1983", "", ""), album("4", "34307115", 987, "Erreur", "1990", "", ""),
                album("6", "99999999", 3, "Ailleurs", "1985", "", ""));
        List<BnfRecord> same = List.of(album("11", "10000001", 2, "Deux", "1999", "", ""), album("12", "10000001", 3, "Trois", "1999", "", ""));
        List<BnfRecord> apart = List.of(album("11", "10000001", 2, "Quatre", "1999", "", ""), album("12", "10000001", 3, "Cinq", "1999", "", ""));

        assertThat(THORGAL.albums(Stream.concat(main.stream(), same.stream()).toList())).extracting(ComicAlbum::title)
                .containsExactly("Un", "Deux", "Trois", "Quatre");
        assertThat(THORGAL.albums(Stream.concat(main.stream(), apart.stream()).toList())).extracting(ComicAlbum::number)
                .containsExactly(1, 2, 4);
    }

    @Test
    void a_special_edition_gives_the_title_of_a_missing_album_but_not_its_barcode() {
        List<ComicAlbum> albums = THORGAL.albums(List.of(album("1", "34307115", 1, "Un", "1980", "", ""),
                album("2", "34307115", 2, "Deux", "1985", "9782803600000", "Éd. de luxe"), album("3", "34307115", 3, "Trois", "1983", "", ""),
                album("4", "34307115", 4, "Quatre", "2001", "9782803600001", "Tirage limité")));

        assertThat(albums).extracting(ComicAlbum::title).containsExactly("Un", "Deux", "Trois");
        assertThat(albums.get(1).codes()).isEmpty();
    }

    @Test
    void a_title_numbered_two_ways_keeps_the_number_most_records_give() {
        List<BnfRecord> printings = List.of(album("1", "34307115", 1, "Un", "1980", "", ""), album("2", "34307115", 2, "Trois", "1998", "", ""),
                album("3", "34307115", 4, "Quatre", "1980", "", ""), album("4", "10000001", 1, "Un", "1980", "", ""),
                album("5", "10000001", 3, "Trois", "1980", "", ""), album("6", "20000002", 1, "Un", "2002", "", ""),
                album("8", "20000002", 3, "Trois", "2002", "", ""));

        assertThat(THORGAL.albums(printings)).extracting(ComicAlbum::number).containsExactly(1, 3, 4);
    }

    @Test
    void the_title_of_an_album_is_read_after_its_number_when_the_series_takes_its_place() {
        BnfRecord album = new BnfRecord("cb1x", "Thorgal", "36 Aniel", List.of(), "Le Lombard", "2018", "", "fre", "Thorgal", 36, "34307115",
                "", false, "", DRAWN, "", List.of(), false, List.of());
        assertThat(THORGAL.albums(List.of(album))).isEmpty(); // alone so far from the first one, a number is a mistake
        BnfRecord near = new BnfRecord("cb1x", "Thorgal", "3 Les 3 vieillards", List.of(), "Le Lombard", "1981", "", "fre", "Thorgal", 3,
                "34307115", "", false, "", DRAWN, "", List.of(), false, List.of());
        assertThat(THORGAL.albums(List.of(near))).extracting(ComicAlbum::title).containsExactly("Les 3 vieillards");
    }

    @Test
    void a_comic_is_a_drawn_book_the_bnf_files_with_the_comics() {
        BnfRecord comic = album("1", "", 1, "Polina", "2011", "", "");
        assertThat(ComicSeries.isComic(comic)).isTrue();
        assertThat(ComicSeries.isComic(filed(List.of("txt"), "", List.of("805")))).isFalse();
        assertThat(ComicSeries.isComic(filed(DRAWN, "jpn", List.of("805")))).isFalse();
        // The picture books of small children are drawn too.
        assertThat(ComicSeries.isComic(filed(DRAWN, "", List.of("809")))).isFalse();
        assertThat(ComicSeries.isComic(filed(DRAWN, "", List.of("920", "741.569 2")))).isTrue();
    }

    private static BnfRecord filed(List<String> content, String original, List<String> subjects) {
        return new BnfRecord("cb1x", "Titre", "", List.of(), "", "", "", "fre", "", null, "", "", false, "", content, original, subjects, false, List.of());
    }
}
