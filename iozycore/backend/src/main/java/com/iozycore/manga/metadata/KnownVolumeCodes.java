package com.iozycore.manga.metadata;

import com.iozycore.core.domain.catalog.EntityType;
import com.iozycore.core.metadata.BarcodeLookup;
import com.iozycore.core.metadata.BarcodeMetadataProvider;
import com.iozycore.core.metadata.MetadataCandidate;
import lombok.RequiredArgsConstructor;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.util.Optional;

/**
 * The ISBNs of {@link KnownVolumes}, asked before any source: they name the series, the edition and the number,
 * where Google Books may only know "Romance Dawn".
 */
@Component
@Order(0)
@RequiredArgsConstructor
class KnownVolumeCodes implements BarcodeMetadataProvider {

    private final KnownVolumes volumes;

    @Override
    public boolean supports(EntityType entityType) {
        return volumes.supports(entityType);
    }

    @Override
    public Optional<MetadataCandidate> lookup(String barcode) {
        return volumes.lookup(barcode);
    }

    @Override
    public BarcodeLookup lookupDetailed(String barcode) {
        return lookup(barcode).map(BarcodeLookup::found).orElseGet(BarcodeLookup::absent);
    }
}
