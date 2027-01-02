package com.iozycore.comic.bnf;

import com.iozycore.core.metadata.general.BnfRecords.BnfRecord;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.tuple;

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
    void the_brackets_of_the_cataloguer_are_not_in_the_title() {
        assertThat(THORGAL.albums(List.of(album("1", "34307115", 1, "[1]", "1980", "", ""), album("2", "34307115", 2, "[2] Bienvenue", "1981", "", ""),
                album("3", "34307115", 3, "Le loup en [slip]", "1982", "", "")))).extracting(ComicAlbum::title)
                .containsExactly("", "Bienvenue", "Le loup en slip");
    }

    @Test
    void a_subtitle_most_albums_bear_is_not_their_title() {
        assertThat(THORGAL.albums(java.util.stream.IntStream.rangeClosed(1, 5).mapToObj(i -> album("1" + i, "34307115", i,
                i == 5 ? "Le dernier" : "Fils des âges farouches", "198" + i, "", "")).toList())).extracting(ComicAlbum::title)
                .containsExactly("", "", "", "", "Le dernier");
    }

    @Test
    void the_first_album_of_a_series_named_after_an_album_gives_it_no_barcode() {
        BnfRecord other = new BnfRecord("cb5x", "Kriss de Valnor", "Tome 1", List.of(), "Le Lombard", "2010", "9782803627516", "fre",
                "Les mondes de Thorgal", null, "55555555", "", false, "Je n'oublie rien !", DRAWN, "", List.of("805"), false, List.of());

        assertThat(THORGAL.albums(List.of(album("1", "34307115", 1, "Kriss de Valnor", "2004", "9782803620036", ""), other)))
                .singleElement().extracting(ComicAlbum::codes).isEqualTo(List.of("9782803620036"));
    }

    @Test
    void an_old_printing_under_a_longer_name_gives_its_barcode() {
        BnfRecord old = new BnfRecord("cb5x", "La magicienne trahie", "", List.of(), "Le Lombard", "1979", "9782803600000", "fre",
                "Les exploits de Thorgal", 1, "55555555", "", false, "", List.of("txt"), "", List.of(), false, List.of());

        assertThat(THORGAL.albums(List.of(album("1", "34307115", 1, "La magicienne trahie", "1980", "", ""), old)))
                .singleElement().extracting(ComicAlbum::codes).isEqualTo(List.of("9782803600000"));
    }

    @Test
    void the_question_leaves_the_word_and_out() {
        assertThat(BnfComics.titled("Orcs et Gobelins")).isEqualTo("bib.title all \"orcs gobelins\"");
    }

    @Test
    void an_undetermined_language_is_no_language() {
        String xml = "<r><record id=\"ark:/12148/cb1\"><datafield tag=\"101\"><subfield code=\"a\">und</subfield></datafield>"
                + "<datafield tag=\"200\"><subfield code=\"a\">Tigres volants</subfield></datafield></record></r>";

        assertThat(com.iozycore.core.metadata.general.BnfRecords.parse(xml).records()).singleElement()
                .extracting(BnfRecord::language).isEqualTo("");
    }

    @Test
    void two_writings_of_a_title_are_one_key() {
        assertThat(ComicSeries.key("Ernest & Rebecca")).isEqualTo(ComicSeries.key("Ernest et Rebecca"));
        assertThat(ComicSeries.key("L'œuf")).isEqualTo(ComicSeries.key("L'Oeuf"));
    }

    @Test
    void the_cartoon_on_dvd_gives_no_barcode_to_the_album() {
        assertThat(THORGAL.albums(List.of(album("1", "34307115", 1, "La magicienne trahie", "1980", "9782803635092", ""),
                album("2", "34307115", 1, "La magicienne trahie", "2003", "3309450018465", "")))).singleElement()
                .extracting(ComicAlbum::codes).isEqualTo(List.of("9782803635092"));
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
    void a_record_with_several_writings_of_the_title_is_one_list() {
        // "Yoko Tsuno" and "Yoko Tsuno électronicienne" are one record of the BnF.
        BnfRecord other = album("2", "99999999", 2, "Deux", "1981", "", "");
        BnfRecord written = new BnfRecord("cb5x", "Trois", "", List.of(), "Le Lombard", "1982", "", "fre", "Thorgal le Viking", 3, "99999999",
                "", false, "", DRAWN, "", List.of(), false, List.of());

        assertThat(THORGAL.albums(List.of(album("1", "99999999", 1, "Un", "1980", "", ""), other, written))).extracting(ComicAlbum::title)
                .containsExactly("Un", "Deux", "Trois");
    }

    @Test
    void a_longer_name_is_the_series_when_its_albums_have_the_same_titles() {
        List<BnfRecord> main = List.of(album("1", "34307115", 2, "Deux", "1980", "", ""), album("2", "34307115", 3, "Trois", "1981", "", ""));

        assertThat(THORGAL.albums(Stream.concat(main.stream(), longer("Un", "Deux", "Trois")).toList())).extracting(ComicAlbum::title)
                .containsExactly("Un", "Deux", "Trois");
        assertThat(THORGAL.albums(Stream.concat(main.stream(), longer("La jeunesse", "Ailleurs", "Plus loin")).toList())).extracting(ComicAlbum::title)
                .containsExactly("Deux", "Trois");
    }

    @Test
    void the_albums_another_publisher_sold_meanwhile_fill_the_hole() {
        List<BnfRecord> main = List.of(album("1", "34307115", 1, "Un", "1980", "", ""), album("2", "34307115", 4, "Quatre", "1990", "", ""));

        assertThat(THORGAL.albums(Stream.concat(main.stream(), Stream.of(album("3", "88888888", 2, "Deux", "1985", "", ""),
                album("4", "88888888", 3, "Trois", "1986", "", ""))).toList())).extracting(ComicAlbum::title)
                .containsExactly("Un", "Deux", "Trois", "Quatre");
        assertThat(THORGAL.albums(Stream.concat(main.stream(), Stream.of(album("3", "88888888", 2, "Intégrale 2", "2008", "", ""),
                album("4", "88888888", 3, "Intégrale 3", "2009", "", ""))).toList())).extracting(ComicAlbum::title).containsExactly("Un", "Quatre");
    }

    @Test
    void the_picture_books_of_the_same_name_are_not_the_series() {
        List<BnfRecord> tales = List.of(tale(1), tale(2), tale(3));

        assertThat(THORGAL.albums(Stream.concat(tales.stream(), Stream.of(album("1", "34307115", 1, "Un", "1980", "", ""))).toList()))
                .extracting(ComicAlbum::title).containsExactly("Un");
    }

    @Test
    void an_album_filed_with_the_childrens_books_by_mistake_stays_in_its_series() {
        List<BnfRecord> records = List.of(tale(1), tale(2), filed(3, "805"));

        assertThat(THORGAL.albums(records)).extracting(ComicAlbum::number).containsExactly(1, 2, 3);
    }

    private static BnfRecord filed(int number, String subject) {
        BnfRecord tale = tale(number);
        return new BnfRecord(tale.id(), tale.title(), "", List.of(), tale.publisher(), tale.year(), "", "fre", tale.series(), number,
                tale.seriesId(), "", false, "", DRAWN, "", List.of(subject), false, List.of());
    }

    private static BnfRecord drawings(String title, int number) {
        return new BnfRecord("cb7" + number + "x", title, "", List.of(), "", "2004", "", "fre", "Thorgal", number, "34307115", "", false,
                "[planches originales]", List.of("txt"), "", List.of(), false, List.of());
    }

    private static BnfRecord tale(int number) {
        return new BnfRecord("cb8" + number + "x", "Conte " + number, "", List.of(), "Le Lombard", "2019", "", "fre", "Thorgal", number, "55555555",
                "", false, "", DRAWN, "", List.of("809"), false, List.of());
    }

    private static Stream<BnfRecord> longer(String... titles) {
        return java.util.stream.IntStream.range(0, titles.length).mapToObj(i -> new BnfRecord("cb9" + i + "x", titles[i], "", List.of(), "Dargaud",
                "2003", "", "fre", "Les aventures du grand Thorgal", i + 1, "77777777", "", false, "", DRAWN, "", List.of(), false, List.of()));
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
    void a_book_of_several_albums_does_not_give_its_barcode_to_one_of_them() {
        BnfRecord subtitled = new BnfRecord("cb2x", "Thorgal", "1", List.of(), "Le Lombard", "2013", "9782803600002", "fre", "Thorgal", 1, "43719076",
                "", false, "l'intégrale", DRAWN, "", List.of(), false, List.of());
        BnfRecord named = new BnfRecord("cb3x", "Un", "", List.of(), "Le Lombard", "1992", "9782803600003", "fre", "L'intégrale Thorgal", 1, "35000000",
                "", false, "", DRAWN, "", List.of(), false, List.of());

        assertThat(THORGAL.albums(List.of(album("1", "34307115", 1, "Un", "1980", "9782803600001", ""), subtitled, named)))
                .extracting(ComicAlbum::title, ComicAlbum::codes).containsExactly(tuple("Un", List.of("9782803600001")));
    }

    @Test
    void the_drawings_of_an_album_give_its_title_and_year_and_no_album_after_the_last_one() {
        assertThat(THORGAL.albums(List.of(album("1", "34307115", 1, "Un", "1980", "", ""), drawings("Deux", 2),
                album("3", "34307115", 3, "Trois", "2010", "", ""), drawings("Trois", 3), drawings("Quatre", 4))))
                .extracting(ComicAlbum::title, ComicAlbum::year).containsExactly(tuple("Un", "1980"), tuple("Deux", "2004"), tuple("Trois", "2004"));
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
