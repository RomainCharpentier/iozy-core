package com.iozycore.manga.metadata;

import com.iozycore.core.domain.shared.Barcodes;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.stream.IntStream;

import static org.assertj.core.api.Assertions.assertThat;

class KnownVolumesTest {

    private static final KnownVolumes VOLUMES = new KnownVolumes();

    @Test
    void the_volumes_of_a_common_series_are_there_and_a_book_is_recognized() {
        List<VolumeCandidate> ajin = VOLUMES.searchVolumes("Ajin", "", List.of());
        assertThat(ajin).filteredOn(volume -> "Glénat".equals(volume.edition())).extracting(VolumeCandidate::volumeNumber)
                .containsExactlyInAnyOrderElementsOf(IntStream.rangeClosed(1, 17).boxed().toList());
        VolumeCandidate third = ajin.stream().filter(volume -> volume.volumeNumber() == 3).findFirst().orElseThrow();
        assertThat(VOLUMES.lookup(third.isbn())).get().satisfies(book -> {
            assertThat(book.title()).isEqualTo("Ajin");
            assertThat(book.volume().number()).isEqualTo(3);
        });
        assertThat(new KnownVolumeCodes(VOLUMES).lookupDetailed("9780000000002").knownAbsent()).isTrue();
        assertThat(VOLUMES.searchVolumes("Ajin Gaiden", "", List.of())).isEmpty();
        assertThat(VOLUMES.searchVolumes("Ajin", "Gamon SAKURAI", List.of())).isEqualTo(ajin);
        assertThat(VOLUMES.searchVolumes("Ajin", "Somebody Else", List.of())).isEmpty();
    }

    /** The series sold in France under another name than the anime, or that the BnF files in a way of its own. */
    @ParameterizedTest
    @CsvSource(delimiter = '|', quoteCharacter = '#', value = {
            "Akame ga Kill! | Kurokawa | 15", "Cobra | Taifu Comics | 15", "Darling in the Franxx | Delcourt-Tonkam | 8",
            "Gloutons et Dragons | Casterman | 14", "Hajime no Ippo | Kurokawa | 30", "Hajime no Ippo | Saison 3 | 21",
            "High School of the Dead | Pika | 7", "Kakegurui | Soleil | 19", "Medaka Box | Tonkam | 22",
            "Negima! Magister Negi Magi | Pika | 38", "Ranma ½ | Glénat | 38", "Samurai 8 | Kana | 5",
            "Samurai Deeper Kyo | Kana | 38", "The Breaker | Booken manga | 10", "Yuyu Hakusho | Kana | 19",
            "Zatch Bell! | Kana | 33", "Eyeshield 21 | Glénat | 37", "I\"s | Tonkam | 15", "Look Back | Kazé / Crunchyroll | 1",
            "Goodbye, Eri | Kazé / Crunchyroll | 1", "Zom 100: Bucket List of the Dead | Kana | 19",
            "Shaman King: The Super Star | Kana | 10", "Shaman King | Kana | 32", "Wotakoi | Kana | 11", "GTO | Pika | 25",
            "Saint Seiya: The Lost Canvas | Kurokawa | 25", "Saint Seiya | Kana | 28", "Pokémon Adventures | Arc Or et Argent | 3",
            "The Kurosagi Corpse Delivery Service | Pika | 21", "Gintama | Kana | 77", "Détective Conan | Kana | 107",
            "Land of the Lustrous | Glénat | 13", "Coq de combat | Delcourt | 34", "Sanctuary | Kabuto | 12", "Overlord | Ototo | 18",
            "Fairy Tail : 100 Years Quest | Pika | 20", "Boy's Abyss | Kana | 18", "Reincarnated as a Sword | Ototo | 17"})
    void a_series_is_whole_by_the_name_of_its_anime_too(String title, String edition, int last) {
        assertThat(VOLUMES.searchVolumes(title, "", List.of()))
                .filteredOn(volume -> VolumeCandidate.editionKey(edition).equals(VolumeCandidate.editionKey(volume.edition())))
                .extracting(VolumeCandidate::volumeNumber)
                .containsExactlyInAnyOrderElementsOf(IntStream.rangeClosed(1, last).boxed().toList());
    }

    /** The books the BnF lacks or files under another number: from the Sudoc, or from the second code of their record. */
    @ParameterizedTest
    @CsvSource({"9782871298342, Naruto, 20", "9782723492584, One Piece, 13", "9782871294153, Hunter x Hunter, 12",
            "9782505005230, Hunter x Hunter, 25", "9782845803268, Gantz, 5", "9782505012207, Zipang, 30",
            "9782372874960, The Ancient Magus' Bride, 12",
            "9782871296645, Inu-Yasha, 16", "9782723423007, Sailor Moon, 13", "9782752300720, Rainbow, 6",
            "9782355929489, My Hero Academia, 1", "9782723495615, Tokyo Ghoul, 1",
            "9782811637743, Card Captor Sakura, 6", "9791032707081, My Hero Academia : Team Up Mission, 1"})
    void a_book_the_bnf_lacks_is_recognized(String code, String title, int number) {
        assertThat(VOLUMES.lookup(code)).get().satisfies(book -> {
            assertThat(book.title()).isEqualTo(title);
            assertThat(book.volume().number()).isEqualTo(number);
        });
    }

    /** What the builder must never ship: a series without volumes, a hole, a wrong code, or one code for two books. */
    @Test
    void every_shipped_series_has_its_volumes_and_every_code_names_one_book() throws Exception {
        JsonNode works = new ObjectMapper().readTree(getClass().getResourceAsStream("/catalogue/known-works.json")).path("MANGA");
        Set<String> codes = new HashSet<>();
        for (JsonNode work : works) {
            String title = work.path("title").asString();
            List<VolumeCandidate> volumes = VOLUMES.volumesOf(work.path("id").asString());
            assertThat(volumes).as(title).isNotEmpty();
            for (VolumeCandidate volume : volumes) {
                if (volume.isbn() != null) {
                    assertThat(Barcodes.normalize(volume.isbn())).as(title + " " + volume).contains(volume.isbn());
                    assertThat(codes.add(volume.isbn())).as(title + " " + volume).isTrue();
                }
            }
            Map<String, Set<Integer>> plain = volumes.stream().filter(volume -> !VolumeCandidate.isNamedEdition(volume.edition()))
                    .collect(Collectors.groupingBy(VolumeCandidate::edition,
                            Collectors.mapping(VolumeCandidate::volumeNumber, Collectors.toSet())));
            plain.values().stream().max(Comparator.comparingInt(Set::size))
                    .ifPresent(run -> assertThat(run).as(title)
                            .containsAll(IntStream.rangeClosed(1, run.stream().mapToInt(n -> n).max().orElseThrow()).boxed().toList()));
        }
        assertThat(codes).hasSizeGreaterThan(10470);
    }
}
