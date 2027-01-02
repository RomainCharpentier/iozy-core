package com.iozycore.comic.bnf;

import org.junit.jupiter.api.Test;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class KnownComicsBuilderRulesTest {

    @Test
    void a_code_noted_by_hand_leaves_the_wrong_album_and_reaches_its_own() {
        Map<String, Object> flyingTigers = new HashMap<>(Map.of("number", 4, "codes", List.of("9782800112008", "9782800112220")));
        Map<String, Object> theirReturn = new HashMap<>(Map.of("number", 26));
        List<Map<String, Object>> series = List.of(Map.of("title", "Buck Danny", "albums", List.of(flyingTigers, theirReturn)));
        var lines = KnownComicsBuilder.noted(List.of("# series | number | code | source", "", "Buck Danny | 26 | 9782800112220 | a page",
                "Buck Danny | 4 | -9782800112220 | a page"));

        KnownComicsBuilder.addNoted(series, lines);

        assertThat(flyingTigers).containsEntry("codes", List.of("9782800112008"));
        assertThat(theirReturn).containsEntry("codes", List.of("9782800112220"));
        assertThatThrownBy(() -> KnownComicsBuilder.addNoted(series, lines)).hasMessageContaining("nothing to do");
        assertThatThrownBy(() -> KnownComicsBuilder.addNoted(series, KnownComicsBuilder.noted(List.of("Buck Danny | 5 | 9782800112015 | a page"))))
                .hasMessageContaining("no such album");
        assertThatThrownBy(() -> KnownComicsBuilder.noted(List.of("Buck Danny | 26 | 9782800112221 | a wrong key"))).hasMessageContaining("codes.txt");
    }

    @Test
    void a_code_the_bnf_gives_to_two_albums_stays_with_the_one_it_was_read_on() {
        Map<String, Object> atTable = new HashMap<>(Map.of("number", 49, "codes", List.of("9782205062946")));
        Map<String, Object> noLackOfAir = new HashMap<>(Map.of("number", 51, "codes", List.of("9782205062946")));
        List<Map<String, Object>> series = List.of(Map.of("title", "Garfield", "albums", List.of(atTable, noLackOfAir)));

        KnownComicsBuilder.addNoted(series, KnownComicsBuilder.noted(List.of("Garfield | 49 | 9782205062946 | a page")));

        assertThat(atTable).containsEntry("codes", List.of("9782205062946"));
        assertThat(noLackOfAir).doesNotContainKey("codes");
    }

    @Test
    void the_name_of_the_series_is_not_the_end_of_a_title() {
        assertThat(KnownComicsBuilder.same("achille talon", "achille talon et le tresor de virgule", "tresor de virgule")).isTrue();
        assertThat(KnownComicsBuilder.same("agrippine", "combats d agrippine", "agrippine")).isFalse();
        assertThat(KnownComicsBuilder.same("agrippine", "agrippine", "agrippine")).isTrue();
    }
}
