package com.iozycore.core.metadata.general;

import com.iozycore.core.domain.catalog.EntityType;
import com.iozycore.core.metadata.BarcodeLookup;
import com.iozycore.core.metadata.CategorySources;
import com.iozycore.core.metadata.MetadataCandidate;
import com.iozycore.core.metadata.MetadataProvider;
import com.iozycore.core.metadata.MetadataSource;
import com.iozycore.core.metadata.SourceUnavailableException;
import com.iozycore.core.metadata.general.CodeTitleSource.CodeTitle;
import org.junit.jupiter.api.Test;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

class GeneralSourcesTest {

    private static final EntityType GAMES = new EntityType(UUID.randomUUID(), "BOARD_GAME", "Jeux", Set.of(), Set.of());

    private static final CategorySources UNIVERSE = new CategorySources() {
        @Override
        public List<MetadataSource> sources() {
            return List.of(new MetadataSource("BOARD_GAME", "WIKIDATA", "Wikidata"),
                    new MetadataSource("BOARD_GAME", "BNF", "BnF"), new MetadataSource("BOARD_GAME", "UPCITEMDB", "UPC"));
        }

        @Override
        public Map<String, String> wikidataPaths() {
            return Map.of("bggId", "wdt:P2339");
        }
    };

    private static class Wikidata extends WikidataTitles {
        final List<String> asked = new ArrayList<>();
        boolean silent;

        Wikidata() {
            super(List.of(UNIVERSE));
        }

        @Override
        String ask(String query) {
            asked.add(query);
            if (silent) {
                throw new SourceUnavailableException("down");
            }
            return """
                    {"results": {"bindings": [
                      {"id": {"value": "9209"}, "fr": {"value": "Les Aventuriers du rail"}, "mul": {"value": "Ticket to Ride"}},
                      {"id": {"value": "39856"}, "mul": {"value": "DIXIT"}},
                      {"id": {"value": "366013"}}]}}""";
        }
    }

    @Test
    void wikidata_names_a_whole_search_in_french_with_one_call() {
        Wikidata wikidata = new Wikidata();
        List<MetadataCandidate> found = List.of(work("Ticket to Ride", "9209"), work("Dixit", "39856"), work("Heat", "366013"));

        for (int twice = 0; twice < 2; twice++) {
            assertThat(wikidata.complete(GAMES, "", found)).extracting(w -> w.attributes().get("titleFrench"))
                    // The same name keeps the writing of the source; no French name adds nothing.
                    .containsExactly("Les Aventuriers du rail", "Dixit", null);
        }
        assertThat(wikidata.asked).hasSize(1);
        assertThat(wikidata.details(Map.of("bggId", "9209"))).containsEntry("titleFrench", "Les Aventuriers du rail");
        assertThat(wikidata.supports(GAMES)).isTrue();
        assertThat(wikidata.supports(GAMES.withDisabledSources(Set.of("WIKIDATA")))).isFalse();
    }

    @Test
    void a_silent_wikidata_leaves_the_search_as_it_is_and_no_strange_id_reaches_the_query() {
        Wikidata wikidata = new Wikidata();
        wikidata.silent = true;
        List<MetadataCandidate> found = List.of(work("Ticket to Ride", "9209"));
        assertThat(wikidata.complete(GAMES, "", found)).isEqualTo(found);
        wikidata.complete(GAMES, "", List.of(work("X", "1\" } DROP")));
        assertThat(wikidata.asked).hasSize(1);
    }

    @Test
    void a_barcode_finds_the_work_the_shop_speaks_of_and_stays_on_it() {
        MetadataProvider bgg = new MetadataProvider() {
            @Override
            public boolean supports(EntityType entityType) {
                return true;
            }

            @Override
            public List<MetadataCandidate> search(String query) {
                return List.of(work("Ticket", "1"), work("Ticket to Ride", "9209"), work("Ticket to Ride: Europe", "14996"));
            }
        };
        CodeTitleProvider provider = new CodeTitleProvider(
                List.of(source("BNF", null), source("UPCITEMDB", new CodeTitle("Days of Wonder Ticket to Ride Board Game", "Days of Wonder", false))),
                List.of(bgg), List.of(UNIVERSE));

        MetadataCandidate found = provider.lookupDetailed(GAMES, "0824968717912").candidate();
        assertThat(found.attributes()).containsEntry("bggId", "9209").containsKey("barcode");
        // An ISBN is a book, never a game; a silent source is not an absence.
        assertThat(provider.lookupDetailed(GAMES, "9782344009307").knownAbsent()).isTrue();
        CodeTitleProvider silent = new CodeTitleProvider(List.of(new CodeTitleSource() {
            @Override
            public String sourceCode() {
                return "BNF";
            }

            @Override
            public Optional<CodeTitle> titleOf(String code) {
                throw new SourceUnavailableException("429");
            }
        }), List.of(bgg), List.of(UNIVERSE));
        assertThat(silent.lookupDetailed(GAMES, "0824968717912")).isEqualTo(BarcodeLookup.unavailable());
    }

    @Test
    void the_words_of_a_shop_are_taken_off_a_title() {
        assertThat(CodeTitleProvider.withoutShopWords(new CodeTitle("Mario Kart 8 Deluxe - Nintendo Switch Game", "Nintendo", false)))
                .isEqualTo("Mario Kart 8 Deluxe");
        assertThat(CodeTitleProvider.withoutShopWords(new CodeTitle(
                "Nintendo Switch: The Legend of Zelda: Breath of the Wild EU Version Region Free", "Nintendo", false)))
                .isEqualTo("The Legend of Zelda: Breath of the Wild");
        assertThat(CodeTitleProvider.withoutShopWords(new CodeTitle("UNO", "Uno", false))).isEqualTo("UNO");
    }

    @Test
    void reads_the_title_of_a_bnf_record_and_of_a_shop_article() {
        assertThat(BnfCodeTitles.parse("""
                <r xmlns:mxc="info:lc/xmlns/marcxchange-v2"><mxc:datafield tag="200"><mxc:subfield code="a">The \u0098legend\u009c of Zelda</mxc:subfield>
                <mxc:subfield code="b">Ressource</mxc:subfield><mxc:subfield code="i">Breath of the wild</mxc:subfield></mxc:datafield></r>"""))
                .contains(new CodeTitle("The legend of Zelda Breath of the wild", "", true));
        assertThat(BnfCodeTitles.parse("<r/>")).isEmpty();
        assertThat(UpcItemDbCodeTitles.parse("{\"items\":[{\"title\":\"Catan\",\"brand\":\"Kosmos\"}]}"))
                .contains(new CodeTitle("Catan", "Kosmos", false));
        assertThat(UpcItemDbCodeTitles.parse("{\"items\":[]}")).isEmpty();
    }

    private static CodeTitleSource source(String code, CodeTitle title) {
        return new CodeTitleSource() {
            @Override
            public String sourceCode() {
                return code;
            }

            @Override
            public Optional<CodeTitle> titleOf(String barcode) {
                return Optional.ofNullable(title);
            }
        };
    }

    private static MetadataCandidate work(String title, String bggId) {
        return new MetadataCandidate("BGG", bggId, title, null, Map.of("bggId", bggId));
    }
}
