package com.iozycore.core.application.barcode;

import com.iozycore.core.domain.catalog.Entity;
import com.iozycore.core.domain.catalog.EntityType;
import com.iozycore.core.domain.shared.Barcodes;
import com.iozycore.core.metadata.BarcodeLookup;
import com.iozycore.core.metadata.BarcodeMetadataProvider;
import com.iozycore.core.metadata.MetadataCandidate;
import com.iozycore.core.metadata.MetadataSearchService;
import com.iozycore.core.metadata.catalog.CatalogSearchService;
import com.iozycore.core.testing.InMemoryEntityRepository;
import com.iozycore.core.testing.InMemoryEntityTypeRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class LearnedBarcodeServiceTest {

    private static final String ISBN = "9782505011118";

    private final Map<String, LearnedBarcodes.Learned> table = new HashMap<>();
    private final InMemoryEntityRepository works = new InMemoryEntityRepository();
    private final InMemoryEntityTypeRepository types = new InMemoryEntityTypeRepository();
    private BarcodeLookup sourceAnswer = BarcodeLookup.absent();
    private final EntityType books = types.save(EntityType.create("BOOKS", "Livres", Set.of("READ"), Set.of()));
    private final Entity work = works.save(Entity.create(books.id(), "Akira"));

    private final BarcodeMetadataProvider source = new BarcodeMetadataProvider() {
        @Override
        public boolean supports(EntityType entityType) {
            return true;
        }

        @Override
        public Optional<MetadataCandidate> lookup(String barcode) {
            return sourceAnswer.candidateIfAny();
        }

        @Override
        public BarcodeLookup lookupDetailed(String barcode) {
            return sourceAnswer;
        }
    };

    private final LearnedBarcodeService service = new LearnedBarcodeService(new LearnedBarcodes() {
        @Override
        public Optional<Learned> find(String code) {
            return Optional.ofNullable(table.get(code));
        }

        @Override
        public void save(String code, Learned learned, UUID learnedBy) {
            table.put(code, learned);
        }
    }, works, types, new MetadataSearchService(List.of(), List.of(source), new CatalogSearchService(works)));

    @ParameterizedTest
    @CsvSource({"4006381333931,4006381333931", "96385074,96385074", "036000291452,0036000291452",
            "978-2-505-01111-8,9782505011118", "2-87129-414-3,9782871294146"})
    void reads_a_code_with_a_right_check_digit(String scanned, String kept) {
        assertThat(Barcodes.normalize(scanned)).contains(kept);
    }

    @ParameterizedTest
    @ValueSource(strings = {"4006381333932", "96385075", "036000291453", "123", "", "40063813339AB"})
    void refuses_anything_else(String scanned) {
        assertThatThrownBy(() -> service.learn(scanned, work.id(), null, null, true))
                .isInstanceOf(IllegalArgumentException.class);
        assertThat(table).isEmpty();
    }

    @Test
    void a_volume_of_the_catalogue_is_found_by_its_code_without_asking_a_source() {
        sourceAnswer = BarcodeLookup.unavailable();
        Entity akira = works.findById(work.id()).orElseThrow();
        akira.addVariant("Tome 2", Map.of("volumeNumber", 2, "barcode", ISBN));
        works.save(akira);

        assertThat(service.findLearned(books, "978-2-505-01111-8", false)).get().satisfies(found -> {
            assertThat(found.externalId()).isEqualTo(work.id().toString());
            assertThat(found.volume().number()).isEqualTo(2);
        });

        // Two volumes with the same code: it names neither.
        akira.addVariant("Tome 3", Map.of("volumeNumber", 3, "barcode", ISBN));
        works.save(akira);
        assertThat(service.findLearned(books, ISBN, false)).isEmpty();
    }

    @Test
    void a_book_that_a_source_knows_is_changed_by_an_administrator_only() {
        sourceAnswer = BarcodeLookup.found(new MetadataCandidate("S", "1", "Dragon Ball", null, Map.of()));

        assertThatThrownBy(() -> service.learn(ISBN, work.id(), null, null, false))
                .isInstanceOf(IllegalStateException.class);
        assertThat(table).isEmpty();

        service.learn(ISBN, work.id(), null, null, true);
        assertThat(table).containsKey(ISBN);
    }

    @Test
    void a_book_is_not_learned_while_a_source_is_silent() {
        sourceAnswer = BarcodeLookup.unavailable();

        assertThatThrownBy(() -> service.learn(ISBN, work.id(), null, null, false))
                .isInstanceOf(IllegalStateException.class);
        // A game is not a book: no source is asked.
        assertThatCode(() -> service.learn("4006381333931", work.id(), null, null, false)).doesNotThrowAnyException();
    }

    @Test
    void a_book_no_source_knows_is_learned_by_anyone() {
        service.learn(ISBN, work.id(), null, null, false);

        assertThat(service.findLearned(books, ISBN, false)).get()
                .satisfies(found -> assertThat(found.title()).isEqualTo("Akira"));
    }
}
