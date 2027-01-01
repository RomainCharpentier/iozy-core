package com.iozycore.manga.metadata;

import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.stream.IntStream;

import static org.assertj.core.api.Assertions.assertThat;

class KnownVolumesTest {

    @Test
    void the_volumes_of_a_common_series_are_there_and_a_book_is_recognized() {
        KnownVolumes volumes = new KnownVolumes();
        List<VolumeCandidate> ajin = volumes.searchVolumes("Ajin", "", List.of());
        assertThat(ajin).filteredOn(volume -> "Glénat".equals(volume.edition())).extracting(VolumeCandidate::volumeNumber)
                .containsExactlyInAnyOrderElementsOf(IntStream.rangeClosed(1, 17).boxed().toList());
        VolumeCandidate third = ajin.stream().filter(volume -> volume.volumeNumber() == 3).findFirst().orElseThrow();
        assertThat(volumes.lookup(third.isbn())).get().satisfies(book -> {
            assertThat(book.title()).isEqualTo("Ajin");
            assertThat(book.volume().number()).isEqualTo(3);
        });
        assertThat(new KnownVolumeCodes(volumes).lookupDetailed("9780000000002").knownAbsent()).isTrue();
        assertThat(volumes.searchVolumes("Ajin Gaiden", "", List.of())).isEmpty();
    }
}
