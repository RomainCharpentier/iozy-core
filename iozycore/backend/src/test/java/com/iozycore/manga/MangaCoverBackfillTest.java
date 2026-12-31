package com.iozycore.manga;

import com.iozycore.core.domain.catalog.Entity;
import com.iozycore.core.domain.catalog.EntityType;
import com.iozycore.core.domain.catalog.EntityTypeFixtures;
import com.iozycore.core.domain.catalog.Variant;
import com.iozycore.core.metadata.CoverImageCheck;
import com.iozycore.core.testing.InMemoryEntityRepository;
import com.iozycore.core.testing.InMemoryEntityTypeRepository;
import com.iozycore.core.metadata.QuotaExceededException;
import com.iozycore.manga.metadata.CoversByIsbn;
import com.iozycore.manga.metadata.RelatedSeriesService;
import com.iozycore.manga.metadata.StoredVolumeSearch;
import com.iozycore.manga.metadata.StoredVolumeSearchKey;
import com.iozycore.manga.metadata.TomeSearchService;
import com.iozycore.manga.metadata.VolumeCandidate;
import com.iozycore.manga.testing.InMemoryVolumeSearchCacheRepository;
import com.iozycore.manga.metadata.VolumeSearchProvider;
import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.util.ArrayList;
import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * The automatic cover backfill: which volumes, which candidate, what a
 * refused cover and a silent provider leave behind.
 */
class MangaCoverBackfillTest {

    private final InMemoryEntityRepository entities = new InMemoryEntityRepository();
    private final ScriptedProvider provider = new ScriptedProvider();
    private final InMemoryVolumeSearchCacheRepository cache = new InMemoryVolumeSearchCacheRepository();
    private final TomeSearchService tomeSearchService = new TomeSearchService(List.of(provider), cache);
    private final List<CoverImageCheck> checks = new ArrayList<>();
    private final Map<String, String> isbnCovers = new HashMap<>();
    private final CoversByIsbn byIsbn = (type, isbns) -> isbnCovers;

    private MangaCoverBackfill backfill(int seriesPerRun) {
        return new MangaCoverBackfill(new InMemoryEntityTypeRepository(EntityTypeFixtures.MANGA), entities, tomeSearchService,
                new RelatedSeriesService(List.of()), checks, byIsbn, cache, true, seriesPerRun, Duration.ZERO);
    }

    @Test
    void gives_each_volume_without_a_cover_the_candidate_of_its_number_and_edition() {
        Entity berserk = serie("Berserk", "Kentarou Miura");
        Variant t1 = tome(berserk, 1, "Glénat", null);
        Variant t2 = tome(berserk, 2, "Glénat", "https://deja.la/t2.jpg");
        Variant t3 = tome(berserk, 3, "Glénat", null);
        Variant t9 = tome(berserk, 9, "Glénat", null);
        entities.save(berserk);
        provider.answers.put("Berserk", List.of(
                candidate("glénat", 1, "https://bnf/t1.jpg"),
                candidate("Deluxe", 1, "https://bnf/deluxe-1.jpg"),
                candidate("Deluxe", 3, "https://bnf/deluxe-3.jpg"),
                candidate("Glénat", 2, "https://bnf/t2-autre.jpg"),
                candidate("Glénat", 9, null)));

        MangaCoverBackfill.Result result = backfill(10).run();

        assertThat(result).isEqualTo(new MangaCoverBackfill.Result(1, 1, false));
        Entity saved = entities.findById(berserk.id()).orElseThrow();
        // Same number and same edition, whatever the case.
        assertThat(cover(saved, t1)).isEqualTo("https://bnf/t1.jpg");
        // A volume that already has a cover is never touched.
        assertThat(cover(saved, t2)).isEqualTo("https://deja.la/t2.jpg");
        // The number only exists in another edition: no cover rather than that one.
        assertThat(cover(saved, t3)).isNull();
        // A candidate without a cover gives nothing.
        assertThat(cover(saved, t9)).isNull();
    }

    @Test
    void takes_back_a_cover_lent_by_another_edition() {
        Entity berserk = serie("Berserk", "Kentarou Miura");
        Variant t1 = tome(berserk, 1, "Glénat", "https://bnf/prestige-1.jpg");
        Variant t2 = tome(berserk, 2, "Glénat", "https://bnf/prestige-2.jpg");
        Variant t3 = tome(berserk, 3, "Prestige", "https://bnf/prestige-3.jpg");
        entities.save(berserk);
        provider.answers.put("Berserk", List.of(
                candidate("Glénat", 1, "https://bnf/t1.jpg"),
                candidate("Édition Prestige", 1, "https://bnf/prestige-1.jpg"),
                candidate("Édition Prestige", 2, "https://bnf/prestige-2.jpg"),
                candidate("Édition Prestige", 3, "https://bnf/prestige-3.jpg")));

        backfill(10).run();

        Entity saved = entities.findById(berserk.id()).orElseThrow();
        assertThat(cover(saved, t1)).isEqualTo("https://bnf/t1.jpg");
        assertThat(cover(saved, t2)).isEqualTo("");
        assertThat(cover(saved, t3)).isEqualTo("https://bnf/prestige-3.jpg");
    }

    @Test
    void a_series_merged_into_another_one_during_the_search_does_not_come_back() {
        Entity absorbed = serie("Pluto VO", "Naoki Urasawa");
        tome(absorbed, 1, "Kana", null);
        entities.save(absorbed);
        provider.answers.put("Pluto VO", List.of(candidate("Kana", 1, "https://bnf/1.jpg")));
        checks.add(url -> {
            entities.deleteById(absorbed.id());
            return true;
        });

        assertThat(backfill(10).run()).isEqualTo(new MangaCoverBackfill.Result(1, 0, false));
        assertThat(entities.findById(absorbed.id())).isEmpty();
    }

    @Test
    void skips_the_series_that_miss_nothing_and_a_cover_a_check_refuses() {
        Entity complete = serie("Complète", "Auteur");
        tome(complete, 1, "Kana", "https://ok/1.jpg");
        entities.save(complete);
        // Already searched once: nothing left to look for.
        cache.store("complete", "auteur");
        Entity pluto = serie("Pluto", "Naoki Urasawa");
        Variant t1 = tome(pluto, 1, "Kana", null);
        entities.save(pluto);
        provider.answers.put("Pluto", List.of(candidate("Kana", 1, "https://morte/1.jpg")));
        checks.add(url -> !url.contains("morte"));

        MangaCoverBackfill.Result result = backfill(10).run();

        assertThat(result).isEqualTo(new MangaCoverBackfill.Result(1, 0, false));
        assertThat(provider.titles).containsExactly("Pluto");
        assertThat(cover(entities.findById(pluto.id()).orElseThrow(), t1)).isNull();
    }

    @Test
    void searches_once_a_series_never_searched_for_the_covers_of_the_volumes_it_misses() {
        Entity complete = serie("Monster", "Naoki Urasawa");
        tome(complete, 1, "Kana", "https://ok/1.jpg");
        entities.save(complete);
        Entity anonyme = serie("Sans auteur", "");
        tome(anonyme, 1, "Kana", "https://ok/a1.jpg");
        entities.save(anonyme);
        provider.answers.put("Monster", List.of(candidate("Kana", 2, "https://bnf/monster-2.jpg")));

        assertThat(backfill(10).run()).isEqualTo(new MangaCoverBackfill.Result(1, 0, false));
        // The result is stored for the work page; a series without author is never searched (Batch 126).
        assertThat(provider.titles).containsExactly("Monster");
        assertThat(cache.findKeysByEntityTypeId(EntityTypeFixtures.MANGA.id())).isNotEmpty();

        provider.titles.clear();
        assertThat(backfill(10).run()).isEqualTo(new MangaCoverBackfill.Result(0, 0, false));
        assertThat(provider.titles).isEmpty();
    }

    @Test
    void searches_again_a_series_whose_stored_result_comes_from_an_older_chain() {
        Entity complete = serie("One Piece", "Eiichiro Oda");
        tome(complete, 1, "Glénat", "https://ok/1.jpg");
        entities.save(complete);
        cache.save(EntityTypeFixtures.MANGA.id(), "one piece", "eiichiro oda", List.of(), TomeSearchService.CHAIN_VERSION - 1,
                java.time.Instant.now());

        assertThat(backfill(10).run().seriesSearched()).isEqualTo(1);
    }

    @Test
    void with_every_volume_source_off_no_run_is_spent_on_a_series_that_misses_nothing() {
        Entity complete = serie("One Piece", "Eiichiro Oda");
        tome(complete, 1, "Glénat", "https://ok/1.jpg");
        entities.save(complete);
        MangaCoverBackfill off = new MangaCoverBackfill(new InMemoryEntityTypeRepository(EntityTypeFixtures.MANGA
                .withDisabledSources(java.util.Set.of("BNF", "GOOGLE_BOOKS", "OPEN_LIBRARY"))), entities, tomeSearchService,
                new RelatedSeriesService(List.of()), checks, byIsbn, cache, true, 10, Duration.ZERO);

        assertThat(off.run().seriesSearched()).isZero();
    }

    @Test
    void stops_at_the_first_silent_provider_after_keeping_what_it_got_and_bounds_a_run() {
        Entity a = serie("A", "Auteur A");
        Variant a1 = tome(a, 1, "Kana", null);
        entities.save(a);
        Entity b = serie("B", "Auteur B");
        tome(b, 1, "Kana", null);
        entities.save(b);
        Entity c = serie("C", "Auteur C");
        tome(c, 1, "Kana", null);
        entities.save(c);
        provider.answers.put("A", List.of(candidate("Kana", 1, "https://bnf/a1.jpg")));
        provider.failAfter = 1;

        MangaCoverBackfill.Result result = backfill(10).run();

        assertThat(result).isEqualTo(new MangaCoverBackfill.Result(2, 1, true));
        assertThat(provider.titles).containsExactly("A", "B");
        assertThat(cover(entities.findById(a.id()).orElseThrow(), a1)).isEqualTo("https://bnf/a1.jpg");

        provider.titles.clear();
        provider.failAfter = null;
        assertThat(backfill(1).run()).isEqualTo(new MangaCoverBackfill.Result(1, 0, false));
        assertThat(provider.titles).containsExactly("B");
    }

    @Test
    void goes_on_while_a_silent_provider_does_not_stop_the_answers() {
        // Google Books at its quota, the BnF answering: the usual state of an instance.
        ScriptedProvider bnf = new ScriptedProvider();
        bnf.answers.put("A", List.of(candidate("Kana", 1, "https://bnf/a1.jpg")));
        // An old printing: the BnF knows the volume but has no image for it.
        bnf.answers.put("B", List.of(candidate("Kana", 1, null)));
        bnf.answers.put("C", List.of(candidate("Kana", 1, "https://bnf/c1.jpg")));
        ScriptedProvider google = new ScriptedProvider();
        google.failAfter = 0;
        TomeSearchService service = new TomeSearchService(List.of(bnf, google), cache);
        Entity a = serie("A", "Auteur A");
        Variant a1 = tome(a, 1, "Kana", null);
        entities.save(a);
        Entity b = serie("B", "Auteur B");
        tome(b, 1, "Kana", null);
        entities.save(b);
        Entity c = serie("C", "Auteur C");
        Variant c1 = tome(c, 1, "Kana", null);
        entities.save(c);
        Entity d = serie("D", "Auteur D");
        tome(d, 1, "Kana", null);
        entities.save(d);
        MangaCoverBackfill backfill = new MangaCoverBackfill(new InMemoryEntityTypeRepository(EntityTypeFixtures.MANGA), entities,
                service, new RelatedSeriesService(List.of()), checks, byIsbn, cache, true, 10, Duration.ZERO);

        MangaCoverBackfill.Result result = backfill.run();

        // A got its cover, B an answer without one (not a silence), C its cover;
        // D got nothing at all while a source was silent: the run stops there.
        assertThat(result).isEqualTo(new MangaCoverBackfill.Result(4, 2, true));
        assertThat(bnf.titles).containsExactly("A", "B", "C", "D");
        assertThat(cover(entities.findById(a.id()).orElseThrow(), a1)).isEqualTo("https://bnf/a1.jpg");
        assertThat(cover(entities.findById(c.id()).orElseThrow(), c1)).isEqualTo("https://bnf/c1.jpg");
    }

    @Test
    void asks_the_isbn_of_a_volume_whose_image_is_dead_and_only_then() {
        Entity monster = serie("Monster", "Naoki Urasawa");
        Variant t1 = tome(monster, 1, "Kana", null);
        Variant t2 = tome(monster, 2, "Kana", null);
        Variant t3 = tome(monster, 3, "Kana", null);
        entities.save(monster);
        provider.answers.put("Monster", List.of(
                new VolumeCandidate("Kana", 1, "https://bnf/dead-1.jpg", "T1", "2-87129-366-X", 2001),
                new VolumeCandidate("Kana", 2, "https://bnf/t2.jpg", "T2", "9782871293675", 2001),
                new VolumeCandidate("Kana", 3, null, "T3", "9782871293682", 2002)));
        checks.add(url -> !url.contains("dead"));
        isbnCovers.put("287129366X", "https://ol/t1.jpg");
        isbnCovers.put("9782871293675", "https://ol/t2.jpg");

        assertThat(backfill(10).run()).isEqualTo(new MangaCoverBackfill.Result(1, 2, false));

        Entity saved = entities.findById(monster.id()).orElseThrow();
        assertThat(cover(saved, t1)).isEqualTo("https://ol/t1.jpg");
        assertThat(cover(saved, t2)).isEqualTo("https://bnf/t2.jpg");
        assertThat(cover(saved, t3)).isNull();
    }

    @Test
    void does_nothing_on_an_instance_without_the_manga_category() {
        MangaCoverBackfill backfill = new MangaCoverBackfill(new InMemoryEntityTypeRepository(), entities, tomeSearchService,
                new RelatedSeriesService(List.of()), checks, byIsbn, cache, true, 10, Duration.ZERO);
        assertThat(backfill.run()).isEqualTo(new MangaCoverBackfill.Result(0, 0, false));
    }

    // ------------------------------------------------------------ Factory

    private static Entity serie(String title, String mangaka) {
        Entity entity = Entity.create(EntityTypeFixtures.MANGA.id(), title);
        entity.setAttribute("mangaka", mangaka);
        return entity;
    }

    private static Variant tome(Entity entity, int number, String edition, String cover) {
        Map<String, Object> attributes = new HashMap<>();
        attributes.put("volumeNumber", number);
        attributes.put("edition", edition);
        if (cover != null) {
            attributes.put("coverImageUrl", cover);
        }
        return entity.addVariant("Tome " + number, attributes);
    }

    private static VolumeCandidate candidate(String edition, int number, String imageUrl) {
        return new VolumeCandidate(edition, number, imageUrl, "Titre " + number);
    }

    private static String cover(Entity entity, Variant variant) {
        return entity.variants().stream().filter(v -> v.id().equals(variant.id())).findFirst()
                .map(v -> (String) v.attributes().get("coverImageUrl")).orElse(null);
    }

    /** Answers what it was told per title, records the titles asked, and can go silent from a given call. */
    private static class ScriptedProvider implements VolumeSearchProvider {
        final Map<String, List<VolumeCandidate>> answers = new HashMap<>();
        final List<String> titles = new ArrayList<>();
        Integer failAfter;

        @Override
        public boolean supports(EntityType entityType) {
            return "MANGA".equals(entityType.code());
        }

        @Override
        public List<VolumeCandidate> searchVolumes(String seriesTitle, String author, List<String> excludedTitleFragments) {
            titles.add(seriesTitle);
            if (failAfter != null && titles.size() > failAfter) {
                throw new QuotaExceededException("quota dépassé");
            }
            return answers.getOrDefault(seriesTitle, List.of());
        }
    }
}
