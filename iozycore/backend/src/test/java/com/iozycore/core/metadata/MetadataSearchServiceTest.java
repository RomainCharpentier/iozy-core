package com.iozycore.core.metadata;

import com.iozycore.core.domain.catalog.Entity;
import com.iozycore.core.domain.catalog.EntityRepository;
import com.iozycore.core.domain.catalog.EntityType;
import com.iozycore.core.metadata.catalog.CatalogSearchService;
import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertTimeoutPreemptively;

class MetadataSearchServiceTest {

    private static final EntityType MANGA = new EntityType(UUID.randomUUID(), "MANGA", "Manga", Set.of(), Set.of());

    @Test
    void excludes_candidates_whose_title_is_already_in_the_collection() {
        Entity alreadyOwned = Entity.create(MANGA.id(), "Naruto");
        FakeEntityRepository repository = new FakeEntityRepository(List.of(alreadyOwned));
        FakeMetadataProvider provider = new FakeMetadataProvider(List.of(
                candidate("Naruto"),          // already owned (case-insensitive comparison)
                candidate("Boruto")));         // not yet owned

        MetadataSearchService service = new MetadataSearchService(List.of(provider), List.of(), new CatalogSearchService(repository));

        List<MetadataCandidate> results = service.search(MANGA, "naruto");

        assertThat(results).extracting(MetadataCandidate::title).containsExactly("Boruto");
    }

    @Test
    void keeps_two_works_of_one_title_that_their_source_tells_apart() {
        Entity first = Entity.create(MANGA.id(), "Resident Evil 4");
        first.setAttribute("igdbId", "974");
        MetadataSearchService service = new MetadataSearchService(List.of(new FakeMetadataProvider(List.of(
                new MetadataCandidate("IGDB", "974", "Resident Evil 4", null, Map.of("igdbId", "974")),
                new MetadataCandidate("IGDB", "132181", "Resident Evil 4", null, Map.of("igdbId", "132181"))))),
                List.of(), new CatalogSearchService(new FakeEntityRepository(List.of(first))));

        assertThat(service.search(MANGA, "resident evil 4", true)).hasSize(2);
        assertThat(service.search(MANGA, "resident evil 4")).extracting(MetadataCandidate::externalId).containsExactly("132181");
    }

    @Test
    void a_work_without_a_cover_gets_it_from_the_source_of_its_id_and_a_silence_there_is_no_error() {
        List<MetadataCandidate> found = List.of(new MetadataCandidate("BGG", "13", "Catan", null, Map.of("bggId", "13")),
                new MetadataCandidate("BGG", "14", "Other", "https://own", Map.of("bggId", "14")));
        FakeMetadataProvider provider = new FakeMetadataProvider(found) {
            @Override
            public Map<String, String> covers(List<Map<String, Object>> works) {
                assertThat(works).containsExactly(Map.of("bggId", "13"));
                return Map.of("13", "https://cover");
            }
        };
        FakeMetadataProvider silent = new FakeMetadataProvider(List.of()) {
            @Override
            public Map<String, String> covers(List<Map<String, Object>> works) {
                throw new SourceUnavailableException("429");
            }
        };

        assertThat(new MetadataSearchService(List.of(provider, silent), List.of(), new CatalogSearchService(new FakeEntityRepository(List.of())))
                .search(MANGA, "catan")).extracting(MetadataCandidate::imageUrl).containsExactly("https://cover", "https://own");
    }

    @Test
    void barcode_lookup_is_not_filtered_by_the_collection_so_a_second_copy_can_still_be_attached() {
        Entity alreadyOwned = Entity.create(MANGA.id(), "Naruto");
        FakeEntityRepository repository = new FakeEntityRepository(List.of(alreadyOwned));
        FakeBarcodeProvider barcodeProvider = new FakeBarcodeProvider(candidate("Naruto"));

        MetadataSearchService service =
                new MetadataSearchService(List.of(), List.of(barcodeProvider), new CatalogSearchService(repository));

        Optional<MetadataCandidate> result = service.lookupByBarcode(MANGA, "9780000000000");

        assertThat(result).isPresent();
        assertThat(result.get().title()).isEqualTo("Naruto");
    }

    @Test
    void does_not_call_the_provider_again_for_a_repeated_identical_search() {
        FakeEntityRepository repository = new FakeEntityRepository(List.of());
        FakeMetadataProvider provider = new FakeMetadataProvider(List.of(candidate("Boruto")));
        MetadataSearchService service = new MetadataSearchService(List.of(provider), List.of(), new CatalogSearchService(repository));

        service.search(MANGA, "naruto");
        service.search(MANGA, "NARUTO"); // same query up to case - must remain a cache hit

        assertThat(provider.callCount).isEqualTo(1);
    }

    @Test
    void a_newly_added_entity_is_excluded_even_though_the_underlying_search_is_served_from_cache() {
        FakeEntityRepository repository = new FakeEntityRepository(List.of());
        FakeMetadataProvider provider = new FakeMetadataProvider(List.of(candidate("Naruto"), candidate("Boruto")));
        MetadataSearchService service = new MetadataSearchService(List.of(provider), List.of(), new CatalogSearchService(repository));

        List<MetadataCandidate> beforeOwning = service.search(MANGA, "naruto");
        repository.entities.add(Entity.create(MANGA.id(), "Naruto")); // added between the two calls
        List<MetadataCandidate> afterOwning = service.search(MANGA, "naruto");

        assertThat(beforeOwning).extracting(MetadataCandidate::title).containsExactlyInAnyOrder("Naruto", "Boruto");
        assertThat(afterOwning).extracting(MetadataCandidate::title).containsExactly("Boruto");
        assertThat(provider.callCount).isEqualTo(1); // the second call remains a cache hit on the provider side
    }

    @Test
    void keeps_an_already_owned_title_when_the_caller_asks_for_it() {
        // The filter serves the ADD screen. Reloading the information of a detail page
        // asks the opposite question - "what does the source know about THIS work?" -
        // and the filter guaranteed zero matches by construction there:
        // on Naruto, the search returned eight derivatives and never the series.
        FakeEntityRepository repository = new FakeEntityRepository(List.of(Entity.create(MANGA.id(), "Naruto")));
        FakeMetadataProvider provider = new FakeMetadataProvider(List.of(candidate("Naruto"), candidate("Boruto")));
        MetadataSearchService service = new MetadataSearchService(List.of(provider), List.of(), new CatalogSearchService(repository));

        assertThat(service.search(MANGA, "naruto")).extracting(MetadataCandidate::title).containsExactly("Boruto");
        assertThat(service.search(MANGA, "naruto", true)).extracting(MetadataCandidate::title)
                .containsExactlyInAnyOrder("Naruto", "Boruto");
    }

    @Test
    void deduplicates_candidates_with_the_same_title_across_providers_keeping_the_first_providers_result() {
        // Real case observed (see history): "Naruto", unchanged in
        // French, comes out of both Jikan/MyAnimeList and
        // GoogleBooksTitleSearchProvider - two identical entries in the
        // list, of no interest to the user.
        FakeMetadataProvider richProvider = new FakeMetadataProvider(List.of(candidate("Naruto")));
        FakeMetadataProvider poorProvider = new FakeMetadataProvider(
                List.of(new MetadataCandidate("GOOGLE_BOOKS", "gb1", "naruto", null, Map.of())));
        MetadataSearchService service = new MetadataSearchService(List.of(richProvider, poorProvider), List.of(), new CatalogSearchService(new FakeEntityRepository(List.of())));

        List<MetadataCandidate> results = service.search(MANGA, "naruto");

        assertThat(results).hasSize(1); // not two "Naruto" entries
        assertThat(results.get(0).source()).isEqualTo("FAKE"); // the first provider in the list wins
    }

    @Test
    void a_silent_source_holds_back_the_first_search_a_little_and_the_next_ones_not_at_all() throws Exception {
        CountDownLatch answers = new CountDownLatch(1);
        MetadataProvider silent = new BlockedProvider(answers, List.of(candidate("Boruto")));
        MetadataProvider quick = new FakeMetadataProvider(List.of(candidate("Naruto")));
        MetadataSearchService service = new MetadataSearchService(List.of(silent, quick), List.of(), new CatalogSearchService(new FakeEntityRepository(List.of())));

        assertThat(service.search(MANGA, "first")).extracting(MetadataCandidate::title).containsExactly("Naruto");
        assertTimeoutPreemptively(Duration.ofSeconds(1), () ->
                assertThat(service.search(MANGA, "second")).extracting(MetadataCandidate::title).containsExactly("Naruto"));

        // What it says in the end is not lost: the same search, asked again, is complete.
        answers.countDown();
        for (int i = 0; i < 100 && service.search(MANGA, "first").size() < 2; i++) {
            Thread.sleep(20);
        }
        assertThat(service.search(MANGA, "first")).extracting(MetadataCandidate::title).containsExactly("Boruto", "Naruto");
    }

    @Test
    void a_slow_source_is_waited_for_when_the_others_found_nothing() {
        CountDownLatch answers = new CountDownLatch(1);
        MetadataProvider slow = new BlockedProvider(answers, List.of(candidate("Boruto")));
        MetadataSearchService service = new MetadataSearchService(List.of(slow, new FakeMetadataProvider(List.of())), List.of(), new CatalogSearchService(new FakeEntityRepository(List.of())));

        CompletableFuture.delayedExecutor(2500, TimeUnit.MILLISECONDS).execute(answers::countDown);
        assertThat(service.search(MANGA, "boruto")).extracting(MetadataCandidate::title).containsExactly("Boruto");
    }

    @Test
    void a_source_that_breaks_does_not_fail_the_search() {
        MetadataProvider broken = new MetadataProvider() {
            @Override
            public boolean supports(EntityType entityType) {
                return true;
            }

            @Override
            public List<MetadataCandidate> search(String query) {
                throw new IllegalStateException("down");
            }
        };
        MetadataSearchService service = new MetadataSearchService(List.of(broken, new FakeMetadataProvider(List.of(candidate("Naruto")))), List.of(), new CatalogSearchService(new FakeEntityRepository(List.of())));

        assertThat(service.search(MANGA, "naruto")).extracting(MetadataCandidate::title).containsExactly("Naruto");
    }

    @Test
    void a_source_that_was_down_is_asked_again_instead_of_being_remembered_as_knowing_nothing() {
        boolean[] down = {true};
        MetadataProvider source = new MetadataProvider() {
            @Override
            public boolean supports(EntityType entityType) {
                return true;
            }

            @Override
            public List<MetadataCandidate> search(String query) {
                if (down[0]) {
                    throw new SourceUnavailableException("429");
                }
                return List.of(candidate("Ligretto"));
            }
        };
        MetadataSearchService service = new MetadataSearchService(List.of(source), List.of(), new CatalogSearchService(new FakeEntityRepository(List.of())));

        assertThat(service.search(MANGA, "ligretto")).isEmpty();
        down[0] = false;
        assertThat(service.search(MANGA, "ligretto")).hasSize(1);
    }

    @Test
    void does_not_call_the_barcode_provider_again_for_a_repeated_identical_barcode() {
        FakeEntityRepository repository = new FakeEntityRepository(List.of());
        FakeBarcodeProvider barcodeProvider = new FakeBarcodeProvider(candidate("Naruto"));
        MetadataSearchService service =
                new MetadataSearchService(List.of(), List.of(barcodeProvider), new CatalogSearchService(repository));

        service.lookupByBarcode(MANGA, "9780000000000");
        service.lookupByBarcode(MANGA, "9780000000000");

        assertThat(barcodeProvider.callCount).isEqualTo(1);
    }

    @Test
    void does_not_cache_a_failed_barcode_lookup_so_a_later_retry_can_still_succeed() {
        FakeEntityRepository repository = new FakeEntityRepository(List.of());
        StatefulBarcodeProvider provider = new StatefulBarcodeProvider(candidate("Naruto"));
        MetadataSearchService service = new MetadataSearchService(List.of(), List.of(provider), new CatalogSearchService(repository));

        Optional<MetadataCandidate> firstAttempt = service.lookupByBarcode(MANGA, "9780000000000"); // simulated network failure
        Optional<MetadataCandidate> secondAttempt = service.lookupByBarcode(MANGA, "9780000000000"); // retry that succeeds

        assertThat(firstAttempt).isEmpty();
        assertThat(secondAttempt).isPresent();
        assertThat(provider.callCount).isEqualTo(2); // no cache hit after the failure
    }

    @Test
    void caches_a_barcode_the_databases_answered_they_do_not_know() {
        // Since the photos of a batch deliver a dozen EANs at once -
        // and an identification takes 1.4 to 5.5 s - re-querying on every
        // analysis a code known to be unfindable costs a lot for
        // nothing.
        FakeEntityRepository repository = new FakeEntityRepository(List.of());
        CountingAbsentBarcodeProvider provider = new CountingAbsentBarcodeProvider();
        MetadataSearchService service = new MetadataSearchService(List.of(), List.of(provider), new CatalogSearchService(repository));

        assertThat(service.lookupByBarcode(MANGA, "9780000000000")).isEmpty();
        assertThat(service.lookupByBarcode(MANGA, "9780000000000")).isEmpty();

        assertThat(provider.callCount).as("an observed absence is remembered").isEqualTo(1);
    }

    @Test
    void a_provider_that_could_not_answer_is_asked_again() {
        // The counterpart, and the more important of the two: remembering an OUTAGE
        // would cache the failure instead of retrying, and a one-second incident
        // would freeze for half an hour.
        FakeEntityRepository repository = new FakeEntityRepository(List.of());
        CountingUnavailableBarcodeProvider provider = new CountingUnavailableBarcodeProvider();
        MetadataSearchService service = new MetadataSearchService(List.of(), List.of(provider), new CatalogSearchService(repository));

        service.lookupByBarcode(MANGA, "9780000000000");
        service.lookupByBarcode(MANGA, "9780000000000");

        assertThat(provider.callCount).as("an outage is never remembered").isEqualTo(2);
    }

    @Test
    void one_database_in_failure_is_enough_to_refuse_caching_the_absence() {
        // "Google Books does not know this code" says nothing as long as Open
        // Library could not answer: the conclusion requires ALL the
        // competent databases to have spoken.
        FakeEntityRepository repository = new FakeEntityRepository(List.of());
        CountingAbsentBarcodeProvider repond = new CountingAbsentBarcodeProvider();
        CountingUnavailableBarcodeProvider muet = new CountingUnavailableBarcodeProvider();
        MetadataSearchService service = new MetadataSearchService(List.of(), List.of(repond, muet), new CatalogSearchService(repository));

        service.lookupByBarcode(MANGA, "9780000000000");
        service.lookupByBarcode(MANGA, "9780000000000");

        assertThat(repond.callCount).isEqualTo(2);
        assertThat(muet.callCount).isEqualTo(2);
    }

    @Test
    void a_provider_that_cannot_tell_the_difference_is_treated_as_a_failure() {
        // The interface default: without lookupDetailed, an empty is never
        // conclusive. This is the cautious behaviour, and the one from before.
        FakeEntityRepository repository = new FakeEntityRepository(List.of());
        SilentBarcodeProvider muet = new SilentBarcodeProvider();
        MetadataSearchService service = new MetadataSearchService(List.of(), List.of(muet), new CatalogSearchService(repository));

        service.lookupByBarcode(MANGA, "9780000000000");
        service.lookupByBarcode(MANGA, "9780000000000");

        assertThat(muet.callCount).isEqualTo(2);
    }

    private static MetadataCandidate candidate(String title) {
        return new MetadataCandidate("FAKE", title, title, null, Map.of());
    }

    private static MetadataCandidate candidate(String title, String externalId) {
        return new MetadataCandidate("FAKE", externalId, title, null, Map.of());
    }

    /** entities is deliberately mutable (defensive copy in compact constructor) -
     * some tests simulate an addition happening between two searches. */
    private record FakeEntityRepository(List<Entity> entities) implements EntityRepository {
        FakeEntityRepository {
            entities = new ArrayList<>(entities);
        }

        @Override
        public Entity save(Entity entity) {
            throw new UnsupportedOperationException();
        }

        @Override
        public Optional<Entity> findById(UUID id) {
            throw new UnsupportedOperationException();
        }

        @Override
        public Optional<Entity> findByTypeAndTitle(UUID entityTypeId, String title) {
            throw new UnsupportedOperationException();
        }

        @Override
        public List<Entity> findAllByType(UUID entityTypeId) {
            return entities;
        }

        @Override
        public boolean existsByType(UUID entityTypeId) {
            throw new UnsupportedOperationException();
        }

        @Override
        public List<Entity> search(String titleQuery, UUID entityTypeId, UUID tagId) {
            throw new UnsupportedOperationException();
        }

        @Override
        public void deleteById(UUID id) {
            throw new UnsupportedOperationException();
        }
    }

    /** callCount is not a record component on purpose: it must stay
     * mutable so that the cache tests can check how many times
     * the "provider" was really called (so not served by the cache). */
    private static class FakeMetadataProvider implements MetadataProvider {
        private final List<MetadataCandidate> results;
        int callCount = 0;

        FakeMetadataProvider(List<MetadataCandidate> results) {
            this.results = results;
        }

        @Override
        public boolean supports(EntityType entityType) {
            return true;
        }

        @Override
        public List<MetadataCandidate> search(String query) {
            callCount++;
            return results;
        }
    }

    /** Answers only once the test says so. */
    private record BlockedProvider(CountDownLatch gate, List<MetadataCandidate> found) implements MetadataProvider {
        @Override
        public boolean supports(EntityType entityType) {
            return true;
        }

        @Override
        public List<MetadataCandidate> search(String query) {
            try {
                gate.await();
            } catch (InterruptedException e) {
                throw new IllegalStateException(e);
            }
            return found;
        }
    }

    private static final class FakeBarcodeProvider implements BarcodeMetadataProvider {
        private final MetadataCandidate result;
        int callCount = 0;

        FakeBarcodeProvider(MetadataCandidate result) {
            this.result = result;
        }

        @Override
        public boolean supports(EntityType entityType) {
            return true;
        }

        @Override
        public Optional<MetadataCandidate> lookup(String barcode) {
            callCount++;
            return Optional.of(result);
        }
    }

    /** Simulates a transient network failure (empty) on the first call, then a
     * real result afterwards - checks that a failure is never cached. */
    /**
     * Returns only an empty Optional, never saying why - as all
     * providers did before this pass.
     */
    private static final class SilentBarcodeProvider implements BarcodeMetadataProvider {
        int callCount = 0;

        @Override
        public boolean supports(EntityType entityType) {
            return true;
        }

        @Override
        public Optional<MetadataCandidate> lookup(String barcode) {
            callCount++;
            return Optional.empty();
        }
    }

    /** Answers, and does not know the code: an OBSERVED absence. */
    private static final class CountingAbsentBarcodeProvider implements BarcodeMetadataProvider {
        int callCount = 0;

        @Override
        public boolean supports(EntityType entityType) {
            return true;
        }

        @Override
        public Optional<MetadataCandidate> lookup(String barcode) {
            return lookupDetailed(barcode).candidateIfAny();
        }

        @Override
        public BarcodeLookup lookupDetailed(String barcode) {
            callCount++;
            return BarcodeLookup.absent();
        }
    }

    /** Could not answer: network, timeout, quota. */
    private static final class CountingUnavailableBarcodeProvider implements BarcodeMetadataProvider {
        int callCount = 0;

        @Override
        public boolean supports(EntityType entityType) {
            return true;
        }

        @Override
        public Optional<MetadataCandidate> lookup(String barcode) {
            return lookupDetailed(barcode).candidateIfAny();
        }

        @Override
        public BarcodeLookup lookupDetailed(String barcode) {
            callCount++;
            return BarcodeLookup.unavailable();
        }
    }

    private static final class StatefulBarcodeProvider implements BarcodeMetadataProvider {
        private final MetadataCandidate result;
        int callCount = 0;

        StatefulBarcodeProvider(MetadataCandidate result) {
            this.result = result;
        }

        @Override
        public boolean supports(EntityType entityType) {
            return true;
        }

        @Override
        public Optional<MetadataCandidate> lookup(String barcode) {
            callCount++;
            return callCount == 1 ? Optional.empty() : Optional.of(result);
        }
    }
}
