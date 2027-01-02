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
    void wikidata_finds_the_work_of_a_french_name_no_source_gave() {
        List<String> asked = new ArrayList<>();
        WikidataTitles wikidata = new WikidataTitles(List.of(UNIVERSE)) {
            @Override
            String ask(String query) {
                asked.add(query);
                return query.contains("gsrsearch") ? """
                        {"results": {"bindings": [
                          {"work": {"value": "Q1"}, "id": {"value": "24480"}, "fr": {"value": "Les Piliers de la Terre"}, "en": {"value": "The Pillars of the Earth"}},
                          {"work": {"value": "Q1"}, "id": {"value": "902"}, "fr": {"value": "Les Piliers de la Terre"}, "en": {"value": "The Pillars of the Earth"}}]}}""" : "{}";
            }
        };

        List<MetadataCandidate> found = wikidata.complete(GAMES, "L'Les piliers de la \"Terre", List.of(work("Terra", "5")));

        // Two ids for one game: the first one given.
        assertThat(found).extracting(MetadataCandidate::title).containsExactly("Terra", "The Pillars of the Earth");
        assertThat(found.get(1).attributes()).containsEntry("bggId", "902").containsEntry("titleFrench", "Les Piliers de la Terre");
        assertThat(asked.get(1)).contains("\"les piliers de la terre haswbstatement:P2339\"");
        int calls = asked.size();
        wikidata.complete(GAMES, "les piliers de la terre", List.of());
        wikidata.complete(GAMES, "Terra", List.of(work("Terra", "5")));
        assertThat(asked).as("kept, and not asked when the work is there").hasSize(calls);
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
    void a_board_game_is_not_the_video_game_of_the_same_name() {
        EntityType videoGames = new EntityType(UUID.randomUUID(), "VIDEO_GAME", "Jeux vidéo", Set.of(), Set.of());
        CategorySources video = new CategorySources() {
            @Override
            public List<MetadataSource> sources() {
                return List.of(new MetadataSource("VIDEO_GAME", "UPCITEMDB", "UPCitemdb"));
            }
        };
        MetadataProvider igdb = new MetadataProvider() {
            @Override
            public boolean supports(EntityType type) {
                return true;
            }

            @Override
            public List<MetadataCandidate> search(String query) {
                return List.of(work("Catan", "1"));
            }
        };
        CodeTitleProvider provider = new CodeTitleProvider(List.of(source("UPCITEMDB", new CodeTitle("Catan Board Game", "Kosmos", false))),
                List.of(igdb), List.of(video, new com.iozycore.boardgame.bgg.BoardGameSources("")));

        assertThat(provider.lookupDetailed(videoGames, "0824968717912").knownAbsent()).isTrue();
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
        assertThat(BnfCodeTitles.title(BnfRecords.parse("""
                <r xmlns:mxc="info:lc/xmlns/marcxchange-v2"><mxc:record id="ark:/12148/cb1"><mxc:datafield tag="200"><mxc:subfield code="a">The \u0098legend\u009c of Zelda</mxc:subfield>
                <mxc:subfield code="b">Ressource</mxc:subfield><mxc:subfield code="i">Breath of the wild</mxc:subfield></mxc:datafield></mxc:record></r>""")))
                .contains(new CodeTitle("The legend of Zelda Breath of the wild", "", true));
        assertThat(BnfCodeTitles.title(BnfRecords.parse("<r/>"))).isEmpty();
        assertThat(UpcItemDbCodeTitles.parse("{\"items\":[{\"title\":\"Catan\",\"brand\":\"Kosmos\"}]}"))
                .contains(new CodeTitle("Catan", "Kosmos", false));
        assertThat(UpcItemDbCodeTitles.parse("{\"items\":[]}")).isEmpty();
    }

    @Test
    void the_year_of_a_book_is_not_the_one_its_publisher_moved_in() {
        assertThat(BnfRecords.parse("""
                <r xmlns:mxc="info:lc/xmlns/marcxchange-v2"><mxc:record id="ark:/12148/cb34839007h"><mxc:datafield tag="200"><mxc:subfield code="a">Choc 235</mxc:subfield></mxc:datafield>
                <mxc:datafield tag="210"><mxc:subfield code="c">Dupuis</mxc:subfield><mxc:subfield code="d">1966 -</mxc:subfield><mxc:subfield code="d">1985</mxc:subfield></mxc:datafield></mxc:record></r>""")
                .records()).extracting(BnfRecords.BnfRecord::year).containsExactly("1985");
    }

    @Test
    void the_bnf_finds_any_object_for_a_category_of_ones_own() {
        List<BnfRecords.BnfRecord> records = BnfRecords.parse("""
                <r xmlns:mxc="info:lc/xmlns/marcxchange-v2">
                <mxc:record id="ark:/12148/cb42284376s"><mxc:datafield tag="073"><mxc:subfield code="a">3384442032803</mxc:subfield></mxc:datafield>
                <mxc:datafield tag="200"><mxc:subfield code="a">Le fabuleux destin d'Amélie Poulain</mxc:subfield></mxc:datafield>
                <mxc:datafield tag="210"><mxc:subfield code="c">TF1 vidéo [éd., distrib.]</mxc:subfield><mxc:subfield code="d">[DL 2010]</mxc:subfield></mxc:datafield>
                <mxc:datafield tag="702"><mxc:subfield code="a">Jeunet</mxc:subfield><mxc:subfield code="b">Jean-Pierre</mxc:subfield></mxc:datafield></mxc:record>
                <mxc:record id="ark:/12148/cb37127367q"><mxc:datafield tag="200"><mxc:subfield code="a">Blacksad</mxc:subfield></mxc:datafield>
                <mxc:datafield tag="210"><mxc:subfield code="d">2000-</mxc:subfield></mxc:datafield></mxc:record></r>""").records();
        BnfWorks bnf = new BnfWorks() {
            @Override
            List<BnfRecords.BnfRecord> ask(String query) {
                return records;
            }
        };
        EntityType films = new EntityType(UUID.randomUUID(), "FILM", "Films", Set.of(), Set.of()).withEnabledSources(Set.of("BNF"));

        assertThat(bnf.supports(films)).isTrue();
        assertThat(bnf.supports(GAMES)).isFalse();
        // The record of a whole series is not an object one owns.
        assertThat(bnf.search("amélie")).singleElement().satisfies(film -> assertThat(film.attributes()).isEqualTo(Map.of(
                "bnfId", "cb42284376s", "author", "Jean-Pierre Jeunet", "publisher", "TF1 vidéo", "yearPublished", "2010",
                "barcode", "3384442032803")));
        assertThat(bnf.lookupDetailed("3384442032803").candidate().externalId()).isEqualTo("cb42284376s");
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
