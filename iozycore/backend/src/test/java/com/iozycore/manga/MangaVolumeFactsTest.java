package com.iozycore.manga;

import com.iozycore.core.domain.catalog.Entity;
import com.iozycore.core.domain.catalog.EntityTypeFixtures;
import com.iozycore.core.domain.catalog.Variant;
import com.iozycore.core.testing.InMemoryEntityRepository;
import com.iozycore.core.testing.InMemoryEntityTypeRepository;
import com.iozycore.manga.metadata.KnownVolumes;
import com.iozycore.manga.metadata.VolumeCandidate;
import com.iozycore.manga.testing.InMemoryVolumeSearchCacheRepository;
import org.junit.jupiter.api.Test;

import java.util.HashMap;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

/** What the stored volume searches give to the volumes of the catalogue. */
class MangaVolumeFactsTest {

    private final InMemoryEntityRepository works = new InMemoryEntityRepository();
    private final InMemoryVolumeSearchCacheRepository cache = new InMemoryVolumeSearchCacheRepository();
    private final MangaVolumeFacts facts = new MangaVolumeFacts(
            new InMemoryEntityTypeRepository(EntityTypeFixtures.MANGA), works, cache, new KnownVolumes());
    private final Entity naruto = Entity.create(EntityTypeFixtures.MANGA.id(), "Naruto");

    MangaVolumeFactsTest() {
        naruto.setAttribute("mangaka", "Kishimoto Masashi");
        cache.store("naruto", "kishimoto masashi",
                found("Kana", 1, "2-87129-414-3", "2002-03-07"),
                found("Kana", 2, "978-2-87129-427-1", "2002"),
                found("Kana", 3, "978-2-87129-427-1", null),
                found("Hokage", 1, "978-2-5050-1111-8", "2020"));
    }

    @Test
    void a_volume_takes_the_code_and_the_date_of_its_own_edition() {
        Variant one = volume(1, "Kana");
        Variant hokage = volume(1, "Édition Hokage");
        works.save(naruto);

        assertThat(facts.run()).isEqualTo(2);
        assertThat(attributes(one)).containsEntry("barcode", "9782871294146").containsEntry("releaseDate", "2002-03-07");
        assertThat(attributes(hokage)).containsEntry("barcode", "9782505011118");
        // Nothing new the second time.
        assertThat(facts.run()).isZero();
    }

    @Test
    void a_typed_field_and_a_code_shared_by_two_volumes_are_left_alone() {
        Variant one = volume(1, "Kana");
        Variant two = volume(2, "Kana");
        naruto.typeVariantAttributes(one.id(), Map.of("barcode", "4006381333931"));
        works.save(naruto);

        facts.run();

        assertThat(attributes(one)).containsEntry("barcode", "4006381333931").containsEntry("releaseDate", "2002-03-07");
        assertThat(attributes(two)).doesNotContainKey("barcode").containsEntry("releaseDate", "2002");
    }

    @Test
    void volumes_without_an_edition_take_the_only_one_that_holds_them_all() {
        Variant one = volume(1, null);
        works.save(naruto);
        // Both editions have a volume 1: nothing says which one this is.
        assertThat(facts.run()).isZero();

        volume(3, null);
        works.save(naruto);
        facts.run();
        assertThat(attributes(one)).containsEntry("barcode", "9782871294146");
    }

    @Test
    void a_series_not_read_yet_takes_the_codes_shipped_with_the_app() {
        Entity onePiece = Entity.create(EntityTypeFixtures.MANGA.id(), "One Piece (Oda)");
        onePiece.setAttribute("malId", "13");
        Variant one = onePiece.addVariant("Tome 1", Map.of("volumeNumber", 1, "edition", "Glénat"));
        works.save(onePiece);

        assertThat(facts.run()).isEqualTo(1);
        assertThat(works.findById(onePiece.id()).orElseThrow().variants()).filteredOn(v -> v.id().equals(one.id()))
                .singleElement().satisfies(v -> assertThat(v.attributes()).containsEntry("barcode", "9782723488525"));
    }

    private Variant volume(int number, String edition) {
        Map<String, Object> attributes = new HashMap<>(Map.of("volumeNumber", number));
        if (edition != null) {
            attributes.put("edition", edition);
        }
        return naruto.addVariant("Tome " + number + " " + edition, attributes);
    }

    private Map<String, Object> attributes(Variant variant) {
        return works.findById(naruto.id()).orElseThrow().variants().stream()
                .filter(v -> v.id().equals(variant.id())).findFirst().orElseThrow().attributes();
    }

    private static VolumeCandidate found(String edition, int number, String isbn, String date) {
        return new VolumeCandidate(edition, number, null, "Naruto", isbn, null, date);
    }
}
