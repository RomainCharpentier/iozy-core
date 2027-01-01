package com.iozycore.manga.metadata.bnf;

import com.iozycore.manga.metadata.VolumeCandidate;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import static org.assertj.core.api.Assertions.assertThat;

class BnfVolumeSearchProviderTest {

    @Test
    void tries_the_author_in_both_spellings_at_once_then_the_family_name_alone() {
        assertThat(BnfVolumeSearchProvider.queriesFor("Berserk", "Kentarou Miura")).containsExactly(
                "bib.title all \"Berserk\" and (bib.author all \"Kentarou Miura\" or bib.author all \"Kentaro Miura\")",
                "bib.title all \"Berserk\" and bib.author all \"Miura\"");
        assertThat(BnfVolumeSearchProvider.queriesFor("Spy x Family", "Tatsuya Endou")).containsExactly(
                "bib.title all \"Spy x Family\" and (bib.author all \"Tatsuya Endou\" or bib.author all \"Tatsuya Endo\")",
                "bib.title all \"Spy x Family\" and bib.author all \"Endo\"");
    }

    @Test
    void never_repeats_a_query_and_never_falls_back_to_the_title_alone() {
        // No long vowel: the simplified name is the same, so only the family name is added.
        assertThat(BnfVolumeSearchProvider.queriesFor("Monster", "Naoki Urasawa")).containsExactly(
                "bib.title all \"Monster\" and bib.author all \"Naoki Urasawa\"",
                "bib.title all \"Monster\" and bib.author all \"Urasawa\"");
        // A single word: nothing to fall back to.
        assertThat(BnfVolumeSearchProvider.queriesFor("Monster", "Urasawa")).containsExactly(
                "bib.title all \"Monster\" and bib.author all \"Urasawa\"");
        // No author: the title alone, once, as before.
        assertThat(BnfVolumeSearchProvider.queriesFor("Monster", null)).containsExactly("bib.title all \"Monster\"");
        assertThat(BnfVolumeSearchProvider.queriesFor("Monster", " ")).containsExactly("bib.title all \"Monster\"");
    }

    @Test
    void extracts_the_volume_number_edition_and_publisher_from_a_real_marc_record() throws Exception {
        // Fixture based on the real SRU response of the BnF (checked
        // manually at the user's request, see the history of the
        // conversation) for "Dragon Ball Full Color - L'enfance de Goku"
        // (Glénat, from May 2024) - not found on Google Books
        // whatever the wording tried, but well referenced here
        // thanks to legal deposit.
        BnfVolumeSearchProvider provider = new BnfVolumeSearchProvider(null);
        String xml = realResponse("""
                <mxc:datafield tag="200" ind1="1" ind2=" ">
                  <mxc:subfield code="a">Dragon Ball</mxc:subfield>
                  <mxc:subfield code="b">Texte imprimé</mxc:subfield>
                  <mxc:subfield code="e">full color</mxc:subfield>
                  <mxc:subfield code="e">l'enfance de Goku</mxc:subfield>
                  <mxc:subfield code="h">7</mxc:subfield>
                  <mxc:subfield code="f">Akira Toriyama</mxc:subfield>
                </mxc:datafield>
                <mxc:datafield tag="214" ind1=" " ind2="0">
                  <mxc:subfield code="a">Grenoble</mxc:subfield>
                  <mxc:subfield code="c">Glénat</mxc:subfield>
                  <mxc:subfield code="d">DL 2024-</mxc:subfield>
                </mxc:datafield>
                """);

        List<VolumeCandidate> result = provider.parse(xml, "Dragon Ball");

        assertThat(result).hasSize(1);
        assertThat(result.get(0).volumeNumber()).isEqualTo(7);
        assertThat(result.get(0).edition()).isEqualTo("Full Color - L'enfance De Goku");
        assertThat(result.get(0).imageUrl()).isNull(); // never a cover on the BnF side
    }

    @Test
    void skips_the_series_level_record_that_has_no_volume_number() throws Exception {
        // Real case observed (see history): the "collection" record (without
        // 200$h) appears in the same search results as the
        // records of specific volumes - nothing to propose, unlike the
        // numbered volumes that follow.
        BnfVolumeSearchProvider provider = new BnfVolumeSearchProvider(null);
        String xml = realResponse("""
                <mxc:datafield tag="200" ind1="1" ind2=" ">
                  <mxc:subfield code="a">Dragon ball</mxc:subfield>
                  <mxc:subfield code="b">Texte imprimé</mxc:subfield>
                  <mxc:subfield code="e">full color</mxc:subfield>
                  <mxc:subfield code="e">l'enfance de Goku</mxc:subfield>
                  <mxc:subfield code="f">Akira Toriyama</mxc:subfield>
                </mxc:datafield>
                """);

        List<VolumeCandidate> result = provider.parse(xml, "Dragon Ball");

        assertThat(result).isEmpty();
    }

    @ParameterizedTest
    @CsvSource({"Éd. prestige,Édition Prestige", "Edition prestige,Édition Prestige", "collector,Édition Collector",
            "Éd. Hokage,Édition Hokage", "Dark édition,Dark Édition", "Éd. colossale,Édition Colossale",
            "Nouvelle éd.,Glénat", "Éd. française,Glénat", "2e éd.,Glénat", "Saison 4 - Partie 2,Glénat"})
    void keeps_a_special_edition_apart_from_the_plain_run(String statement, String edition) throws Exception {
        // Berserk (2026-12-30): "Éd. prestige" is only said in 205$a, and its covers ended up on the plain volumes.
        String xml = realResponse("""
                <mxc:datafield tag="200" ind1="1" ind2=" ">
                  <mxc:subfield code="a">Berserk</mxc:subfield>
                  <mxc:subfield code="h">1</mxc:subfield>
                </mxc:datafield>
                <mxc:datafield tag="205" ind1=" " ind2=" ">
                  <mxc:subfield code="a">%s</mxc:subfield>
                </mxc:datafield>
                <mxc:datafield tag="214" ind1=" " ind2="0">
                  <mxc:subfield code="c">Glénat</mxc:subfield>
                </mxc:datafield>
                """.formatted(statement));

        assertThat(new BnfVolumeSearchProvider(null).parse(xml, "Berserk")).singleElement()
                .extracting(VolumeCandidate::edition).isEqualTo(edition);
    }

    @Test
    void falls_back_to_the_publisher_when_no_collection_name_remains() throws Exception {
        BnfVolumeSearchProvider provider = new BnfVolumeSearchProvider(null);
        String xml = realResponse("""
                <mxc:datafield tag="200" ind1="1" ind2=" ">
                  <mxc:subfield code="a">Death Note</mxc:subfield>
                  <mxc:subfield code="h">3</mxc:subfield>
                  <mxc:subfield code="f">Tsugumi Ohba</mxc:subfield>
                </mxc:datafield>
                <mxc:datafield tag="214" ind1=" " ind2="0">
                  <mxc:subfield code="c">Kana</mxc:subfield>
                </mxc:datafield>
                """);

        List<VolumeCandidate> result = provider.parse(xml, "Death Note");

        assertThat(result.get(0).edition()).isEqualTo("Kana");
    }

    @Test
    void normalizes_the_edition_or_accented_word_regardless_of_case_or_accent() throws Exception {
        // Real case observed on "Fairy Tail" (see history): the BnF
        // indexes the same publisher ("Pika") with or without the word
        // "édition"/"edition" accented or not depending on the record, otherwise
        // forming several distinct edition tabs for a single real
        // publisher.
        BnfVolumeSearchProvider provider = new BnfVolumeSearchProvider(null);
        String withoutAccent = realResponse("""
                <mxc:datafield tag="200" ind1="1" ind2=" ">
                  <mxc:subfield code="a">Fairy Tail</mxc:subfield>
                  <mxc:subfield code="h">61</mxc:subfield>
                </mxc:datafield>
                <mxc:datafield tag="214" ind1=" " ind2="0">
                  <mxc:subfield code="c">Pika Edition</mxc:subfield>
                </mxc:datafield>
                """);
        String withAccent = realResponse("""
                <mxc:datafield tag="200" ind1="1" ind2=" ">
                  <mxc:subfield code="a">Fairy Tail</mxc:subfield>
                  <mxc:subfield code="h">62</mxc:subfield>
                </mxc:datafield>
                <mxc:datafield tag="214" ind1=" " ind2="0">
                  <mxc:subfield code="c">Pika édition</mxc:subfield>
                </mxc:datafield>
                """);

        assertThat(provider.parse(withoutAccent, "Fairy Tail").get(0).edition()).isEqualTo("Pika Édition");
        assertThat(provider.parse(withAccent, "Fairy Tail").get(0).edition()).isEqualTo("Pika Édition");
    }

    @Test
    void normalizes_the_plural_form_of_edition_too() throws Exception {
        // Real case found while continuing the tests on "Blue Period" (see
        // history): "Pika éditions" (plural) still formed a tab
        // distinct from "Pika Édition" despite normalizes_the_edition_or_accented_word...
        // above - the final \b of this first relaxation never validated
        // a word boundary between "n" and the "s" of the plural.
        BnfVolumeSearchProvider provider = new BnfVolumeSearchProvider(null);
        String xml = realResponse("""
                <mxc:datafield tag="200" ind1="1" ind2=" ">
                  <mxc:subfield code="a">Blue Period</mxc:subfield>
                  <mxc:subfield code="h">3</mxc:subfield>
                </mxc:datafield>
                <mxc:datafield tag="214" ind1=" " ind2="0">
                  <mxc:subfield code="c">Pika éditions</mxc:subfield>
                </mxc:datafield>
                """);

        List<VolumeCandidate> result = provider.parse(xml, "Blue Period");

        assertThat(result.get(0).edition()).isEqualTo("Pika Édition");
    }

    @Test
    void matches_the_series_title_even_when_a_word_boundary_falls_differently() throws Exception {
        // Real case found while continuing the tests on "Cardcaptor Sakura"
        // (see history): the searched MyAnimeList title holds "Cardcaptor"
        // as a single word, while the BnF indexes the real $a with a space
        // ("Card captor Sakura") - a simple case-insensitive comparison
        // was not enough, without ever needing a fuzzy prefix like
        // Google Books (the BnF $a stays the full title, not a
        // longer title to prefix).
        BnfVolumeSearchProvider provider = new BnfVolumeSearchProvider(null);
        String xml = realResponse("""
                <mxc:datafield tag="200" ind1="1" ind2=" ">
                  <mxc:subfield code="a">Card captor Sakura</mxc:subfield>
                  <mxc:subfield code="h">4</mxc:subfield>
                </mxc:datafield>
                """);

        List<VolumeCandidate> result = provider.parse(xml, "Cardcaptor Sakura");

        assertThat(result).hasSize(1);
        assertThat(result.get(0).volumeNumber()).isEqualTo(4);
    }

    @Test
    void excludes_a_known_spin_off_series_flagged_via_related_series_fragments() throws Exception {
        BnfVolumeSearchProvider provider = new BnfVolumeSearchProvider(null);
        String xml = realResponse("""
                <mxc:datafield tag="200" ind1="1" ind2=" ">
                  <mxc:subfield code="a">Dragon Ball</mxc:subfield>
                  <mxc:subfield code="e">super</mxc:subfield>
                  <mxc:subfield code="h">3</mxc:subfield>
                  <mxc:subfield code="f">Akira Toriyama</mxc:subfield>
                </mxc:datafield>
                <mxc:datafield tag="214" ind1=" " ind2="0">
                  <mxc:subfield code="c">Glénat</mxc:subfield>
                </mxc:datafield>
                """);

        List<VolumeCandidate> result = provider.parse(xml, "Dragon Ball", List.of("Dragon Ball Super"));

        assertThat(result).isEmpty();
    }

    @Test
    void ignores_an_unrelated_title_that_does_not_match_the_series_searched() throws Exception {
        BnfVolumeSearchProvider provider = new BnfVolumeSearchProvider(null);
        String xml = realResponse("""
                <mxc:datafield tag="200" ind1="1" ind2=" ">
                  <mxc:subfield code="a">Dragonboule</mxc:subfield>
                  <mxc:subfield code="h">2</mxc:subfield>
                </mxc:datafield>
                """);

        List<VolumeCandidate> result = provider.parse(xml, "Dragon Ball");

        assertThat(result).isEmpty();
    }

    @Test
    void returns_empty_when_there_are_no_records() throws Exception {
        BnfVolumeSearchProvider provider = new BnfVolumeSearchProvider(null);

        List<VolumeCandidate> result = provider.parse(realResponse(""), "Dragon Ball");

        assertThat(result).isEmpty();
    }

    /** Minimal SRU envelope (real BnF namespaces) around
     * a single MARC record whose content is provided by the test -
     * avoids repeating this envelope in each fixture. */
    // ------------------------------------ The children's novels (batch 144)

    private static final String ROMAN_SANS_COLLECTION = """
            <mxc:datafield tag="200" ind1="1" ind2=" ">
              <mxc:subfield code="a">Le secret de Nami</mxc:subfield>
              <mxc:subfield code="b">Texte imprimé</mxc:subfield>
            </mxc:datafield>
            <mxc:datafield tag="210" ind1=" " ind2=" ">
              <mxc:subfield code="a">Paris</mxc:subfield>
              <mxc:subfield code="c">Hachette jeunesse</mxc:subfield>
            </mxc:datafield>
            <mxc:datafield tag="225" ind1="2" ind2=" ">
              <mxc:subfield code="a">One piece</mxc:subfield>
              <mxc:subfield code="v">3</mxc:subfield>
            </mxc:datafield>
            """;

    @Test
    void ecarte_un_roman_jeunesse_que_la_bnf_rattache_a_la_serie() throws Exception {
        // Measured on 2026-09-06: "Le secret de Nami", Bibliothèque verte,
        // 225$a "One piece" $v 3 - a Hachette children's novel drawn from
        // the anime, which the BnF attaches to the series through its collection, and which
        // mangacollec never counted among the volumes. Eleven of these novels
        // made a "Hachette jeunesse" edition of One Piece.
        BnfVolumeSearchProvider provider = new BnfVolumeSearchProvider(null);
        String xml = realResponse(ROMAN_SANS_COLLECTION + """
                <mxc:datafield tag="410" ind1=" " ind2="|">
                  <mxc:subfield code="t">Bibliothèque verte</mxc:subfield>
                </mxc:datafield>
                """);

        assertThat(provider.parse(xml, "One Piece")).isEmpty();
    }

    @Test
    void garde_un_tome_rattache_par_sa_collection_quand_ce_n_est_pas_une_collection_de_romans() throws Exception {
        // The same attachment through 225 without a children's novel mark stays
        // a volume: this is the path of the first Dragon Ball and Boruto.
        BnfVolumeSearchProvider provider = new BnfVolumeSearchProvider(null);

        List<VolumeCandidate> result = provider.parse(realResponse(ROMAN_SANS_COLLECTION), "One Piece");

        assertThat(result).hasSize(1);
        assertThat(result.get(0).volumeNumber()).isEqualTo(3);
        assertThat(result.get(0).edition()).isEqualTo("Hachette jeunesse");
    }

    // ------------------------------------ The derived products (batch 144)

    @Test
    void ecarte_un_art_book_catalogue_comme_un_tome_de_la_serie() throws Exception {
        // Measured on 2026-09-06: "Naruto, grand livre d'Uzumaki" T1 and T2
        // (Kana) took the place of volumes 1 and 2, sent into a
        // separate "Kana (2002)" by the split by ISBN.
        BnfVolumeSearchProvider provider = new BnfVolumeSearchProvider(null);
        String xml = realResponse("""
                <mxc:datafield tag="200" ind1="1" ind2=" ">
                  <mxc:subfield code="a">Naruto</mxc:subfield>
                  <mxc:subfield code="b">Texte imprimé</mxc:subfield>
                  <mxc:subfield code="e">grand livre d'Uzumaki</mxc:subfield>
                  <mxc:subfield code="h">T1</mxc:subfield>
                </mxc:datafield>
                <mxc:datafield tag="210" ind1=" " ind2=" ">
                  <mxc:subfield code="c">Kana</mxc:subfield>
                </mxc:datafield>
                """);

        assertThat(provider.parse(xml, "Naruto")).isEmpty();
    }

    @Test
    void garde_un_tome_dont_le_sous_titre_n_est_ni_une_edition_ni_un_produit_derive() throws Exception {
        // "Grande chance", T21 of Jujutsu Kaisen: a volume subtitle
        // (batch 131), always a volume of the edition of its publisher.
        BnfVolumeSearchProvider provider = new BnfVolumeSearchProvider(null);
        String xml = realResponse("""
                <mxc:datafield tag="200" ind1="1" ind2=" ">
                  <mxc:subfield code="a">Jujutsu Kaisen</mxc:subfield>
                  <mxc:subfield code="b">Texte imprimé</mxc:subfield>
                  <mxc:subfield code="e">Grande chance</mxc:subfield>
                  <mxc:subfield code="h">21</mxc:subfield>
                </mxc:datafield>
                <mxc:datafield tag="214" ind1=" " ind2="0">
                  <mxc:subfield code="c">Ki-oon</mxc:subfield>
                </mxc:datafield>
                """);

        List<VolumeCandidate> result = provider.parse(xml, "Jujutsu Kaisen");

        assertThat(result).hasSize(1);
        assertThat(result.get(0).volumeNumber()).isEqualTo(21);
        assertThat(result.get(0).edition()).isEqualTo("Ki-oon");
    }

    @Test
    void ecarte_une_autre_oeuvre_cataloguee_sous_le_nom_de_la_serie_quand_ses_numeros_doublent_ceux_des_tomes() throws Exception {
        // Measured on 2026-09-06: "Naruto" + $e "Konoha shinden / the steam
        // ninja scrolls" T1 and T2 (a novel, at Kana like the 72 volumes) and
        // "les liens, répliques célèbres" T1 and T2 took the place of
        // volumes 1 and 2; the split by ISBN then sent the real ones
        // into a separate "Kana (2002)". A $e shared by several volumes
        // whose series already has the numbers is another work.
        BnfVolumeSearchProvider provider = new BnfVolumeSearchProvider(null);
        String xml = plusieursNotices(
                tome("Naruto", null, "1"), tome("Naruto", null, "2"), tome("Naruto", null, "3"),
                tome("Naruto", "Konoha shinden / the steam ninja scrolls", "Tome 1"),
                tome("Naruto", "Konoha shinden / the steam ninja scrolls", "Tome 2"),
                // A subtitle carried by ONE single volume stays a volume (batch 131).
                tome("Naruto", "Grande chance", "4"));

        List<VolumeCandidate> result = provider.parse(xml, "Naruto");

        assertThat(result).extracting(VolumeCandidate::volumeNumber).containsExactly(1, 2, 3, 4);
        assertThat(result).extracting(VolumeCandidate::title).noneMatch(titre -> titre.contains("Konoha"));
    }

    @Test
    void a_box_set_never_takes_the_place_of_a_volume() throws Exception {
        // Read on 2026-12-28: "One piece. 1" (2021, 82,80 EUR) holds the first twelve volumes.
        String box = tome("One piece", null, "1").replace("<mxc:datafield tag=\"214\"", """
                <mxc:datafield tag="215" ind1=" " ind2=" "><mxc:subfield code="a">12 vol.</mxc:subfield></mxc:datafield>
                <mxc:datafield tag="214\"""");
        String volume = tome("One piece", null, "2").replace("<mxc:datafield tag=\"214\"", """
                <mxc:datafield tag="215" ind1=" " ind2=" "><mxc:subfield code="a">1 vol. (208 p.)</mxc:subfield></mxc:datafield>
                <mxc:datafield tag="214\"""");

        assertThat(new BnfVolumeSearchProvider(null).parse(plusieursNotices(box, volume), "One Piece"))
                .extracting(VolumeCandidate::volumeNumber).containsExactly(2);
    }

    /** Zipang 30 and 31 start with the same wrong ISBN; Vampire Knight writes its subtitle in $i, My Hero Academia in 225$i. */
    @Test
    void an_isbn_of_two_volumes_gives_way_to_their_own_and_a_subtitle_is_read_where_it_is_written() throws Exception {
        BnfVolumeSearchProvider provider = new BnfVolumeSearchProvider(null);
        assertThat(provider.parse(plusieursNotices(
                record("200a", "Zipang", "200h", "30", "010a", "978-2-505-01320-4", "010a", "978-2-505-01220-7"),
                record("200a", "Zipang", "200h", "31", "010a", "978-2-505-01320-4", "010a", "978-2-505-01221-4"),
                record("200a", "Zipang", "200h", "32", "010a", "978-2-505-01222-1")), "Zipang"))
                .extracting(VolumeCandidate::isbn).containsExactly("978-2-505-01220-7", "978-2-505-01221-4", "978-2-505-01222-1");

        // Volume 6 of Rainbow repeats the ISBN of volume 4: its barcode is right.
        assertThat(provider.parse(plusieursNotices(
                record("200a", "Rainbow", "200h", "4", "010a", "2-7523-0051-4", "073a", "9782752300515"),
                record("200a", "Rainbow", "200h", "6", "010a", "2-7523-0051-4", "073a", "9782752300720")), "Rainbow"))
                .extracting(VolumeCandidate::isbn).containsExactly("2-7523-0051-4", "9782752300720");
        // A press code is not the code of a book.
        assertThat(provider.parse(plusieursNotices(record("200a", "Rainbow", "200h", "1", "073a", "3780382712995")), "Rainbow"))
                .extracting(VolumeCandidate::isbn).containsOnlyNulls();

        assertThat(provider.parse(plusieursNotices(record("200a", "Vampire knight", "200h", "8", "200i", "mémoires")),
                "Vampire Knight : Mémoires")).extracting(VolumeCandidate::volumeNumber).containsExactly(8);
        assertThat(provider.parse(plusieursNotices(record("200a", "Temps libre", "225a", "My hero academia", "225i", "team up mission",
                "225v", "4")), "My Hero Academia : Team Up Mission")).extracting(VolumeCandidate::volumeNumber).containsExactly(4);
    }

    @Test
    void a_series_asked_by_its_original_title_is_found_under_its_french_one() throws Exception {
        String original = plusieursNotices(
                record("200a", "Pour le pire", "454t", "Natsume Arata no kekkon"),
                record("200a", "Pour le pire", "200h", "1", "454t", "Natsume Arata no kekkon", "461t", "Pour le pire", "461v", "1"),
                record("200a", "Le procès", "200h", "2", "454t", "Natsume Arata no kekkon", "461t", "Pour le pire", "461v", "2"));
        // Volume 3 does not say its original title: only the French one finds it.
        String french = plusieursNotices(record("200a", "Pour le pire", "200h", "1"), record("200a", "Pour le pire", "200h", "2"),
                record("200a", "Pour le pire", "200h", "3"));
        List<String> asked = new ArrayList<>();
        BnfVolumeSearchProvider provider = new BnfVolumeSearchProvider(null) {
            @Override
            List<String> ask(String seriesTitle, List<String> queries) {
                asked.addAll(queries);
                return List.of("Pour le pire".equals(seriesTitle) ? french : original);
            }
        };

        assertThat(provider.searchVolumes("Natsume Arata no Kekkon", "Tarou Nogizaka", List.of()))
                .extracting(VolumeCandidate::volumeNumber).containsExactly(1, 2, 3);
        assertThat(provider.frenchTitleOf("Natsume Arata no Kekkon", "Tarou Nogizaka")).contains("Pour le pire");
        asked.clear();
        provider.frenchTitleOf("Vagabond", "Takehiko Inoue");
        assertThat(asked).containsExactly("bib.title all \"Vagabond\" and bib.author all \"Inoe\"",
                "bib.title all \"Vagabond\" and bib.author all \"Inoue\"");
        // A series sold under its own name has that one.
        assertThat(provider.frenchTitleOf("Pour le pire", "Tarou Nogizaka")).contains("Pour le pire");
        // Without an author, "Pour le pire" alone is many books: only the records already found.
        assertThat(provider.searchVolumes("Natsume Arata no Kekkon", null, List.of()))
                .extracting(VolumeCandidate::volumeNumber).doesNotContain(3);
    }

    @Test
    void the_french_title_is_the_one_most_records_bear_for_this_very_work() throws Exception {
        String page = plusieursNotices(
                record("200a", "Les carnets de l'apothicaire", "454t", "Kusuriya no hitorigoto"),
                record("200a", "Les carnets de l'apothicaire T2", "454t", "Kusuriya no hitorigoto"),
                record("200a", "Le guide", "454t", "Kusuriya no hitorigoto"),
                record("200a", "Une enquête", "454t", "Kusuriya no hitorigoto : Maomao"));
        assertThat(BnfVolumeSearchProvider.frenchTitle(List.of(page), "Kusuriya no Hitorigoto")).contains("Les carnets de l'apothicaire");
        assertThat(BnfVolumeSearchProvider.frenchTitle(List.of(page), "Maomao")).isEmpty();
        // The same name in both languages, a long vowel apart.
        assertThat(BnfVolumeSearchProvider.frenchTitle(List.of(plusieursNotices(
                record("200a", "Jigokuraku", "454t", "Jigokūraku"))), "Jigokuuraku")).isEmpty();
    }

    /** A record as its few fields: "200a", "200e", "200h", "461t", "461v", "205a", "010a", each followed by its value. */
    private static String record(String... fields) {
        Map<String, StringBuilder> byTag = new LinkedHashMap<>();
        for (int i = 0; i < fields.length; i += 2) {
            byTag.computeIfAbsent(fields[i].substring(0, 3), tag -> new StringBuilder())
                    .append("<mxc:subfield code=\"").append(fields[i].charAt(3)).append("\">").append(fields[i + 1]).append("</mxc:subfield>");
        }
        byTag.put("214", new StringBuilder("<mxc:subfield code=\"c\">Kana</mxc:subfield>"));
        return "<srw:record><srw:recordData><mxc:record xmlns:mxc=\"info:lc/xmlns/marcxchange-v2\">" + byTag.entrySet().stream()
                .map(field -> "<mxc:datafield tag=\"" + field.getKey() + "\">" + field.getValue() + "</mxc:datafield>")
                .collect(Collectors.joining()) + "</mxc:record></srw:recordData></srw:record>";
    }

    private static List<String> volumes(String title, List<String> otherWorks, String... records) throws Exception {
        return new BnfVolumeSearchProvider(null).parse(plusieursNotices(records), title, otherWorks).stream()
                .map(volume -> volume.edition() + " " + volume.volumeNumber()).toList();
    }

    @Test
    void a_story_in_one_book_is_its_volume_one_unless_the_series_has_numbers() throws Exception {
        String set = record("200a", "Look back");
        String book = record("200a", "Look back", "010a", "978-2-8203-4455-7");
        assertThat(volumes("Look Back", List.of(), set, book)).containsExactly("Kana 1");
        assertThat(volumes("Look Back", List.of(), book, record("200a", "Look back", "200h", "2"))).containsExactly("Kana 2");
    }

    @Test
    void each_season_is_an_edition_whose_numbers_start_again() throws Exception {
        assertThat(volumes("Ippo", List.of(), record("200a", "Ippo", "200h", "1"),
                record("200a", "Ippo, saison 3", "200e", "la défense suprême", "200h", "1"),
                record("200a", "Un titre", "461t", "Ippo, saison 3", "461v", "2")))
                .containsExactly("Kana 1", "Saison 3 1", "Saison 3 2");
    }

    @Test
    void a_volume_with_its_own_title_takes_the_number_it_has_in_the_series() throws Exception {
        assertThat(volumes("Cobra: The Space Pirate", List.of(),
                record("200a", "Magic doll", "200h", "Part 1", "461t", "Cobra, the space pirate", "461v", "11")))
                .containsExactly("Kana 11");
    }

    @Test
    void the_title_may_be_written_subtitle_first_or_with_other_accents() throws Exception {
        assertThat(volumes("Samurai Deeper Kyo", List.of(), record("200a", "Kyô", "200e", "samurai deeper", "200h", "4")))
                .containsExactly("Kana 4");
        assertThat(volumes("Card Captor Sakura", List.of(), record("200a", "Sakura", "200e", "card captor", "200h", "1"),
                record("200a", "Card captor Sakura", "200h", "1"), record("200a", "Sakura", "200e", "card captor", "200h", "2")))
                .containsExactly("Kana 1", "Kana 2");
        assertThat(volumes("Haikyu!!", List.of(), record("200a", "Haikyū !!", "200h", "5"))).containsExactly("Kana 5");
    }

    @Test
    void the_number_may_be_written_in_the_title_and_a_disc_may_come_with_the_book() throws Exception {
        assertThat(volumes("Call of the Night", List.of(), record("200a", "Call of the night - Tome 6"),
                record("200a", "Call of the Night T28"),
                record("200a", "Call of the night", "200b", "Multimédia multisupport", "200h", "19", "215a", "1 vol. (185 p.)"),
                record("200a", "Call of the night", "200b", "Multimédia multisupport", "200h", "3", "215a", "2 DVD vidéo")))
                .containsExactly("Kana 6", "Kana 28", "Kana 19");
    }

    @Test
    void the_arcs_of_a_series_that_start_again_at_one_are_its_editions() throws Exception {
        assertThat(volumes("Pokémon : La Grande Aventure", List.of(),
                record("200a", "Pokémon", "200e", "la grande aventure", "200h", "1", "461t", "Pokémon", "461v", "1"),
                record("200a", "Pokémon Épée et Bouclier", "200h", "5", "225a", "Pokémon"),
                record("200a", "Pokémon", "200e", "la grande aventure", "200e", "Or et Argent", "200h", "1"),
                record("200a", "Pokémon", "200e", "la grande aventure", "200e", "Or et Argent", "200h", "2"),
                record("200a", "Pokémon", "200e", "la grande aventure", "200e", "Diamant &amp; Perle", "200h", "1"),
                record("200a", "Pokémon", "200e", "la grande aventure", "200e", "Diamant et Perle", "200h", "2")))
                .containsExactlyInAnyOrder("Kana 1", "Arc Or Et Argent 1", "Arc Or Et Argent 2", "Arc Diamant Et Perle 1", "Arc Diamant Et Perle 2");
    }

    @Test
    void the_record_of_a_whole_series_confirms_its_volumes_with_a_title_of_their_own() throws Exception {
        assertThat(volumes("Vigilante: my hero academia illegals", List.of(), record("200a", "Vigilante", "200e", "my hero academia illegals"),
                record("200a", "Je suis là !", "461t", "Vigilante", "461v", "1"), record("200a", "Condamnation", "461t", "Vigilante", "461v", "2")))
                .containsExactly("Kana 1", "Kana 2");
    }

    @Test
    void a_sequel_does_not_take_the_volumes_of_the_series_it_is_named_after() throws Exception {
        String[] books = {record("200a", "Boruto", "200e", "two blue vortex", "200h", "1", "461t", "Boruto", "461v", "1"),
                record("200a", "Boruto", "200e", "two blue vortex", "200h", "2", "461t", "Boruto", "461v", "2"),
                record("200a", "Kawaki", "461t", "Boruto", "461v", "1"), record("200a", "Ao", "461t", "Boruto", "461v", "2"),
                record("200a", "Kara", "461t", "Boruto", "461v", "9")};
        assertThat(volumes("Boruto: Two Blue Vortex", List.of(), books)).containsExactly("Kana 1", "Kana 2");
        // Nor its name in France.
        assertThat(BnfVolumeSearchProvider.frenchTitle(List.of(plusieursNotices(record("200a", "Fairy tail", "200e", "100 years quest",
                "200h", "15", "454t", "Fairy Tail 100 Years Quest"))), "Fairy Tail: 100 Years Quest")).isEmpty();
    }

    @Test
    void a_sequel_named_after_the_searched_subtitle_leaves_its_series() throws Exception {
        String[] books = {record("200a", "Saint Seiya", "200e", "the lost canvas", "200h", "1"),
                record("200a", "Saint Seiya", "200e", "the lost canvas", "200e", "chronicles", "200h", "2")};
        assertThat(volumes("Saint Seiya : The Lost Canvas", List.of("Saint Seiya : The Lost Canvas Chronicles"), books))
                .containsExactly("Kana 1");
    }

    @Test
    void another_work_filed_under_the_name_of_the_series_lends_it_no_volume() throws Exception {
        String[] books = {"010a", "978-2-302-09075-0"};
        assertThat(volumes("Gambling School", List.of(), record("200a", "Gambling school", "200h", "13", books[0], books[1]),
                record("200a", "Gambling school twin", "200h", "13", "461t", "Gambling school", "461v", "13"))).containsExactly("Kana 13");
        assertThat(volumes("Shaman King", List.of(), record("200a", "Shaman king 0", "200h", "1", "461t", "Shaman king", "461v", "1")))
                .isEmpty();
        assertThat(volumes("Soul Eater", List.of(), record("200a", "Soul Eater Perfect Edition - T14", "461t", "Soul eater", "461v", "14")))
                .containsExactly("Perfect Édition 14");
        assertThat(volumes("NonNonBâ", List.of(), record("200a", "NonNonBâ", "225a", "Collection Pierre", "225v", "19e livre",
                "010a", "978-2-915492-25-5"))).containsExactly("Kana 1");
    }

    @Test
    void a_sequel_is_left_out_however_its_title_is_cut_and_a_bare_edition_word_names_nothing() throws Exception {
        assertThat(volumes("The Breaker", List.of("The Breaker: New Waves"),
                record("200a", "The breaker", "200e", "ultimate, new waves", "200h", "6"),
                record("200a", "The breaker", "200h", "7", "205a", "Édition"))).containsExactly("Kana 7");
    }

    private static String tome(String serie, String sousTitre, String numero) {
        return """
                <srw:record>
                  <srw:recordData>
                    <mxc:record xmlns:mxc="info:lc/xmlns/marcxchange-v2" format="UNIMARC" type="Bibliographic">
                      <mxc:datafield tag="200" ind1="1" ind2=" ">
                        <mxc:subfield code="a">%s</mxc:subfield>
                        <mxc:subfield code="b">Texte imprimé</mxc:subfield>
                        %s
                        <mxc:subfield code="h">%s</mxc:subfield>
                      </mxc:datafield>
                      <mxc:datafield tag="214" ind1=" " ind2="0">
                        <mxc:subfield code="c">Kana</mxc:subfield>
                      </mxc:datafield>
                    </mxc:record>
                  </srw:recordData>
                </srw:record>
                """.formatted(serie, sousTitre == null ? "" : "<mxc:subfield code=\"e\">" + sousTitre + "</mxc:subfield>", numero);
    }

    private static String plusieursNotices(String... notices) {
        return """
                <?xml version="1.0" encoding="UTF-8"?>
                <srw:searchRetrieveResponse xmlns:srw="http://www.loc.gov/zing/srw/">
                  <srw:numberOfRecords>%d</srw:numberOfRecords>
                  <srw:records>%s</srw:records>
                </srw:searchRetrieveResponse>
                """.formatted(notices.length, String.join("", notices));
    }

    private static String realResponse(String datafields) {
        if (datafields.isBlank()) {
            return """
                    <?xml version="1.0" encoding="UTF-8"?>
                    <srw:searchRetrieveResponse xmlns:srw="http://www.loc.gov/zing/srw/">
                      <srw:numberOfRecords>0</srw:numberOfRecords>
                      <srw:records></srw:records>
                    </srw:searchRetrieveResponse>
                    """;
        }
        return """
                <?xml version="1.0" encoding="UTF-8"?>
                <srw:searchRetrieveResponse xmlns:srw="http://www.loc.gov/zing/srw/">
                  <srw:numberOfRecords>1</srw:numberOfRecords>
                  <srw:records>
                    <srw:record>
                      <srw:recordData>
                        <mxc:record xmlns:mxc="info:lc/xmlns/marcxchange-v2" format="UNIMARC" type="Bibliographic">
                          %s
                        </mxc:record>
                      </srw:recordData>
                    </srw:record>
                  </srw:records>
                </srw:searchRetrieveResponse>
                """.formatted(datafields);
    }
}
