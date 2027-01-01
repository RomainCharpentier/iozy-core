package com.iozycore.core.metadata.general;

import com.iozycore.core.domain.catalog.EntityType;
import com.iozycore.core.domain.shared.Barcodes;
import com.iozycore.core.metadata.BarcodeLookup;
import com.iozycore.core.metadata.BarcodeMetadataProvider;
import com.iozycore.core.metadata.MetadataCandidate;
import com.iozycore.core.metadata.MetadataProvider;
import com.iozycore.core.metadata.SourceUnavailableException;
import com.iozycore.core.metadata.general.BnfRecords.BnfRecord;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * The BnF for a category of one's own that ticked it: films, records, novels, by title or by barcode.
 * One record is one object as it was sold, the DVD apart from the cassette.
 */
@Component
@Order(50)
public class BnfWorks implements MetadataProvider, BarcodeMetadataProvider {

    private static final Logger log = LoggerFactory.getLogger(BnfWorks.class);
    private static final int MAX_RESULTS = 20;

    @Override
    public boolean supports(EntityType entityType) {
        return entityType.enabledSources().contains(BnfCodeTitles.CODE);
    }

    /** It catalogues under the title sold in France. */
    @Override
    public boolean catalogsOriginalTitles() {
        return false;
    }

    @Override
    public List<MetadataCandidate> search(String query) {
        if (BnfRecords.words(query).isEmpty()) {
            return List.of();
        }
        try {
            return read("bib.title all \"" + BnfRecords.words(query) + "\"");
        } catch (SourceUnavailableException e) {
            log.warn("No work from the BnF: {}", e.getMessage());
            return List.of();
        }
    }

    @Override
    public Optional<MetadataCandidate> lookup(String barcode) {
        return lookupDetailed(barcode).candidateIfAny();
    }

    @Override
    public BarcodeLookup lookupDetailed(String barcode) {
        String code = Barcodes.normalize(barcode).orElse(null);
        if (code == null) {
            return BarcodeLookup.absent();
        }
        try {
            return read(BnfCodeTitles.byCode(code)).stream().findFirst().map(BarcodeLookup::found).orElseGet(BarcodeLookup::absent);
        } catch (SourceUnavailableException e) {
            log.warn("Barcode not read at the BnF: {}", e.getMessage());
            return BarcodeLookup.unavailable();
        }
    }

    /** One call to the BnF; the tests answer in its place. */
    List<BnfRecord> ask(String query) {
        return BnfRecords.search(query, 1, MAX_RESULTS).records();
    }

    private List<MetadataCandidate> read(String query) {
        return ask(query).stream().filter(record -> !record.set()).map(BnfWorks::candidate).toList();
    }

    private static MetadataCandidate candidate(BnfRecord record) {
        Map<String, Object> attributes = new HashMap<>();
        attributes.put("bnfId", record.id());
        put(attributes, "author", record.authors().isEmpty() ? "" : record.authors().get(0));
        put(attributes, "publisher", record.publisher());
        put(attributes, "yearPublished", record.year());
        put(attributes, Barcodes.ATTRIBUTE, record.code());
        String part = record.part();
        return new MetadataCandidate(BnfCodeTitles.CODE, record.id(), part.isEmpty() ? record.title() : record.title() + " " + part,
                null, attributes);
    }

    private static void put(Map<String, Object> attributes, String key, String value) {
        if (!value.isEmpty()) {
            attributes.put(key, value);
        }
    }
}
