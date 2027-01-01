package com.iozycore.manga.metadata;

import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Map;
import java.util.TreeMap;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** When the builder of the shipped volumes believes a second source, and what becomes of a code said twice. */
class KnownVolumesBuilderRulesTest {

    @Test
    void a_missing_code_is_taken_from_the_same_publisher_next_to_its_neighbours() {
        Map<String, Map<Integer, String>> editions = editions("Glénat", Map.of(12, "9782723440097", 13, "", 14, "9782723440110"),
                "Perfect Édition", Map.of(12, "9782344000014", 13, ""));
        KnownVolumesBuilder.complete(editions, List.of(
                book("Glénat", 13, "978-2-7234-9258-4"), book("Glénat", 13, "978-2-7234-4010-3"),
                book("Glénat", 13, "978-2-7234-4011-0"), book("Glénat", 14, "978-2-7234-4011-0"),
                book("France Loisirs", 13, "978-2-298-00129-7"), book("Glénat", 12, "978-2-7234-4228-2")));
        assertThat(editions.get("Glénat")).containsEntry(13, "9782723440103").containsEntry(12, "9782723440097");
        assertThat(editions.get("Perfect Édition")).containsEntry(13, "");
    }

    @Test
    void a_code_said_twice_goes_to_the_volume_left_without_one_and_to_one_edition_only() {
        Map<String, Map<Integer, String>> editions = editions("Tonkam", Map.of(1, "9782845802469", 2, "9782845802469", 3, "9782845802803"));
        var claims = KnownVolumesBuilder.withoutRepeatedCodes(editions);
        assertThat(editions.get("Tonkam")).containsEntry(1, "").containsEntry(2, "");
        KnownVolumesBuilder.complete(editions, List.of(book("Tonkam", 1, "978-2-84580-245-2")));
        KnownVolumesBuilder.giveBack(claims, editions);
        assertThat(editions.get("Tonkam")).containsEntry(1, "9782845802452").containsEntry(2, "9782845802469");

        // Nothing tells the two volumes apart: neither gets the code.
        Map<String, Map<Integer, String>> unknown = editions("Kabuto", Map.of(4, "9782752300515", 6, "9782752300515"));
        KnownVolumesBuilder.giveBack(KnownVolumesBuilder.withoutRepeatedCodes(unknown), unknown);
        assertThat(unknown.get("Kabuto").values()).containsOnly("");

        // One book under two names of publisher.
        Map<String, Map<Integer, String>> twoNames = editions("Soleil", Map.of(3, "9782849463932", 4, "9782849464076"),
                "Vegetal", Map.of(4, "9782849464076"));
        KnownVolumesBuilder.giveBack(KnownVolumesBuilder.withoutRepeatedCodes(twoNames), twoNames);
        assertThat(twoNames.get("Soleil")).containsEntry(4, "9782849464076");
        assertThat(twoNames.get("Vegetal")).containsEntry(4, "");
    }

    @Test
    void a_volume_filed_under_the_number_before_gets_its_own_code_back() {
        Map<String, Map<Integer, String>> editions = editions("Kana", Map.of(23, "9782505003106", 24, "9782505005230", 25, ""));
        KnownVolumesBuilder.unmix(editions, List.of(book("Kana", 24, "978-2-505-00356-4"), book("Kana", 24, "978-2-505-00523-0")),
                List.of(book("Kana", 25, "978-2-505-00523-0")));
        assertThat(editions.get("Kana")).containsEntry(24, "9782505003564").containsEntry(25, "9782505005230");
    }

    @Test
    void a_code_noted_by_hand_only_fills_a_volume_without_one() {
        var lines = KnownVolumesBuilder.noted(List.of("# title | edition | number | code | source", "",
                "Inu-Yasha | Kana | 16 | 9782871296645 | https://www.kana.fr/produit/inu-yasha-t16/"));
        Map<String, Map<Integer, String>> editions = editions("Kana", Map.of(15, "9782871296546", 16, ""));
        KnownVolumesBuilder.addNoted(editions, lines);
        assertThat(editions.get("Kana")).containsEntry(16, "9782871296645");
        assertThatThrownBy(() -> KnownVolumesBuilder.addNoted(editions, lines)).hasMessageContaining("nothing to fill");
        assertThatThrownBy(() -> KnownVolumesBuilder.noted(List.of("Inu-Yasha | Kana | 16 | 9782871296646 | a wrong key")))
                .hasMessageContaining("tomes.txt");
    }

    @Test
    void a_volume_that_leaves_its_code_to_a_sequel_takes_its_own_back() {
        List<VolumeCandidate> books = List.of(book("Ki-oon", 1, "979-10-327-0708-1"), book("Ki-oon", 1, "978-2-355-92948-9"),
                book("Ki-oon roman", 1, "979-10-327-0390-8"));
        Map<String, Map<Integer, String>> editions = editions("Ki-oon", Map.of(1, "9791032707081", 2, "9782355929472", 3, "9791032707685"),
                "Ki-oon roman", Map.of(2, "9791032704707"));
        KnownVolumesBuilder.takeBack(editions, "Ki-oon", "9791032707081", books);
        KnownVolumesBuilder.takeBack(editions, "Ki-oon", "9791032707685", books);
        assertThat(editions.get("Ki-oon")).containsExactlyInAnyOrderEntriesOf(Map.of(1, "9782355929489", 2, "9782355929472"));
    }

    @Test
    void the_novel_of_a_series_does_not_pass_for_its_first_volume() {
        Map<String, Map<Integer, String>> editions = editions("Glénat", Map.of(1, "9782344019948", 2, "9782723495622", 3, "9782344000014"));
        KnownVolumesBuilder.leaveSpinOffs(editions, "Tokyo Ghoul", List.of(
                new VolumeCandidate("Glénat", 1, null, "Moments T1", "978-2-344-01994-8", null),
                new VolumeCandidate("Glénat", 1, null, "Tokyo ghoul T1", "978-2-7234-9561-5", null),
                new VolumeCandidate("Glénat", 3, null, "Tokyo ghoul T3", "978-2-344-00001-4", null),
                new VolumeCandidate("Glénat", 3, null, "Le ver T3", "978-2-7234-9563-9", null)));
        assertThat(editions.get("Glénat")).containsEntry(1, "9782723495615").containsEntry(3, "9782344000014");
    }

    private static VolumeCandidate book(String edition, int number, String isbn) {
        return new VolumeCandidate(edition, number, null, "", isbn, null);
    }

    private static Map<String, Map<Integer, String>> editions(Object... namesAndVolumes) {
        Map<String, Map<Integer, String>> editions = new TreeMap<>();
        for (int i = 0; i < namesAndVolumes.length; i += 2) {
            @SuppressWarnings("unchecked") Map<Integer, String> volumes = (Map<Integer, String>) namesAndVolumes[i + 1];
            editions.put((String) namesAndVolumes[i], new TreeMap<>(volumes));
        }
        return editions;
    }
}
