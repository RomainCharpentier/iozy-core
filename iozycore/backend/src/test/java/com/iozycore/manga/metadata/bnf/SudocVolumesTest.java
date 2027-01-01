package com.iozycore.manga.metadata.bnf;

import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class SudocVolumesTest {

    @Test
    void reads_the_open_records_with_the_rules_of_the_bnf_and_leaves_the_ones_made_elsewhere() throws Exception {
        String page = "<srw:records>" + record("12", "978-2-37287-496-0", "Abes") + record("13", "978-2-37287-512-7", "OCLC") + "</srw:records>";
        assertThat(new BnfVolumeSearchProvider(null).parse(List.of(SudocVolumes.asBnf(page)), "The Ancient Magus Bride", List.of()))
                .singleElement().satisfies(book -> {
                    assertThat(book.volumeNumber()).isEqualTo(12);
                    assertThat(book.isbn()).isEqualTo("978-2-37287-496-0");
                    assertThat(book.edition()).isEqualTo("Komikku Édition");
                });
    }

    @Test
    void a_short_title_is_searched_with_the_name_of_its_author() {
        assertThat(SudocVolumes.query("Monster", "Naoki Urasawa")).isEqualTo("mti=monster and lan=fre and aut=urasawa");
        assertThat(SudocVolumes.query("L'Attaque des Titans : Before the Fall", "Ryō Suzukaze"))
                .isEqualTo("mti=attaque and mti=des and mti=titans and mti=before and mti=the and mti=fall and lan=fre");
    }

    private static String record(String number, String isbn, String maker) {
        return "<record><leader>     cam0 22        450 </leader><datafield tag=\"010\"><subfield code=\"a\">" + isbn + "</subfield></datafield>"
                + "<datafield tag=\"200\"><subfield code=\"a\">\u0098The \u009cancient magus bride</subfield><subfield code=\"h\">Vol. "
                + number + "</subfield></datafield><datafield tag=\"214\"><subfield code=\"c\">Komikku éditions</subfield></datafield>"
                + "<datafield tag=\"801\"><subfield code=\"a\">FR</subfield><subfield code=\"b\">" + maker + "</subfield></datafield></record>";
    }
}
