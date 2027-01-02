package com.iozycore.comic;

import com.iozycore.comic.bnf.BnfComics;
import com.iozycore.comic.bnf.ComicAlbum;
import com.iozycore.comic.bnf.KnownAlbums;
import com.iozycore.core.application.review.CatalogueCheck.Question;
import com.iozycore.core.domain.catalog.Entity;
import com.iozycore.core.domain.catalog.EntityType;
import com.iozycore.core.domain.catalog.Variant;
import com.iozycore.core.domain.ownership.OwnershipAdded;
import com.iozycore.core.metadata.SourceUnavailableException;
import com.iozycore.core.testing.InMemoryEntityRepository;
import com.iozycore.core.testing.InMemoryEntityTypeRepository;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

/** A series of the catalogue gets every album it has, and what was typed stays. */
class ComicAlbumBackfillTest {

    private static final EntityType COMIC = EntityType.reconstitute(UUID.randomUUID(), "COMIC", "BD", Set.of(), Set.of());
    private static final String ID = "cb34307115f";

    private final InMemoryEntityTypeRepository types = new InMemoryEntityTypeRepository(COMIC);
    private final InMemoryEntityRepository entities = new InMemoryEntityRepository();
    private final List<String> asked = new ArrayList<>();
    private String silent = "";
    private boolean cached;
    private final BnfComics source = new BnfComics(types, new KnownAlbums()) {
        @Override
        public List<ComicAlbum> albumsOf(String id) {
            asked.add(id);
            if (silent.equals(id)) {
                throw new SourceUnavailableException("The BnF answered 429");
            }
            return ALBUMS;
        }

        @Override
        public Optional<List<ComicAlbum>> known(String id) {
            return cached ? Optional.of(ALBUMS) : Optional.empty();
        }
    };
    private static final List<ComicAlbum> ALBUMS = List.of(
            new ComicAlbum(1, "La magicienne trahie", List.of("9782803604036"), "1980", "Le Lombard", "https://x/1.jpg"),
            new ComicAlbum(2, "L'île des mers gelées", List.of(), "1981", "Le Lombard", null));

    private ComicAlbumBackfill backfill(boolean enabled, int perRun) {
        return new ComicAlbumBackfill(types, entities, source, enabled, perRun, 0, 30);
    }

    private Entity series(String title, String id) {
        Entity series = Entity.create(COMIC.id(), title);
        series.mergeAttributes(Map.of("bnfId", id));
        entities.save(series);
        return series;
    }

    @Test
    void every_album_enters_the_catalogue_and_what_was_typed_stays() {
        Entity thorgal = series("Thorgal", ID);
        Variant mine = thorgal.addVariant("Tome 1", Map.of("volumeNumber", 1));
        thorgal.typeVariantAttributes(mine.id(), Map.of("title", "Mon titre"));
        entities.save(thorgal);

        assertThat(backfill(true, 10).run()).isEqualTo(1);

        Entity read = entities.findById(thorgal.id()).orElseThrow();
        assertThat(read.variants()).extracting(Variant::label).containsExactlyInAnyOrder("Tome 1", "Tome 2");
        assertThat(read.findVariantByLabel("Tome 1").orElseThrow().attributes()).containsEntry("title", "Mon titre")
                .containsEntry("barcode", "9782803604036");
        assertThat(new ComicCatalogueFacts().answersOf(List.of(read)).get(read.id()))
                .containsEntry(Question.FRENCH_TITLE, true).containsEntry(Question.COPY, true).containsEntry(Question.TOTAL, true);
    }

    @Test
    void the_series_just_read_on_screen_is_filled_within_the_add() {
        cached = true;
        Entity thorgal = series("Thorgal", ID);
        backfill(false, 10).onAdded(new OwnershipAdded(UUID.randomUUID(), thorgal.id(), Instant.now()));
        assertThat(entities.findById(thorgal.id()).orElseThrow().variants()).hasSize(2);
        assertThat(asked).isEmpty();
    }

    @Test
    void a_few_series_per_run_and_a_silence_stops_it() {
        series("Une", "cb00000001x");
        series("Deux", "cb00000002x");
        entities.save(Entity.create(COMIC.id(), "Fanzine"));
        ComicAlbumBackfill backfill = backfill(true, 1);

        assertThat(List.of(backfill.run(), backfill.run(), backfill.run())).containsExactly(1, 1, 0);
        assertThat(asked).containsExactlyInAnyOrder("cb00000001x", "cb00000002x");

        silent = "cb00000003x";
        series("Trois", silent);
        assertThat(List.of(backfill.run(), backfill.run())).containsExactly(0, 0);
        silent = "";
        assertThat(backfill.run()).isEqualTo(1);
    }

    @Test
    void does_nothing_when_off() {
        series("Thorgal", ID);
        backfill(false, 10).scheduled();
        assertThat(asked).isEmpty();
    }
}
