package com.iozycore.core.application.barcode;

import com.iozycore.core.application.NotFoundException;
import com.iozycore.core.application.barcode.LearnedBarcodes.Learned;
import com.iozycore.core.domain.catalog.Entity;
import com.iozycore.core.domain.catalog.EntityRepository;
import com.iozycore.core.domain.catalog.EntityType;
import com.iozycore.core.domain.catalog.EntityTypeRepository;
import com.iozycore.core.domain.catalog.Variant;
import com.iozycore.core.metadata.BarcodeLookup;
import com.iozycore.core.metadata.MetadataCandidate;
import com.iozycore.core.metadata.MetadataSearchService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;
import java.util.UUID;

/** Recognizes a barcode: what an account taught first, then the sources (N-08). */
@Service
@RequiredArgsConstructor
public class LearnedBarcodeService {

    /** The source of a candidate that comes from here; its external id is the id of the work. */
    public static final String SOURCE = "LEARNED";

    private final LearnedBarcodes learnedBarcodes;
    private final EntityRepository entityRepository;
    private final EntityTypeRepository entityTypeRepository;
    private final MetadataSearchService metadataSearchService;

    /** @param anyCategory true when a learned code may name a work of another category than the one asked */
    @Transactional(readOnly = true)
    public Optional<MetadataCandidate> findLearned(EntityType entityType, String barcode, boolean anyCategory) {
        return normalize(barcode).flatMap(learnedBarcodes::find)
                .flatMap(learned -> entityRepository.findById(learned.entityId())
                        .filter(work -> anyCategory || work.entityTypeId().equals(entityType.id()))
                        .map(work -> candidate(work, learned.variantId())));
    }

    /** Learns a code or corrects it. An ISBN that a source knows is changed by an administrator only. */
    public void learn(String barcode, UUID entityId, UUID variantId, UUID learnedBy, boolean admin) {
        String code = normalize(barcode).orElseThrow(() -> new IllegalArgumentException("Ce code-barres n'est pas valide."));
        if (entityId == null) {
            throw new IllegalArgumentException("L'œuvre est obligatoire.");
        }
        Entity work = entityRepository.findById(entityId)
                .orElseThrow(() -> new NotFoundException("Œuvre introuvable."));
        if (variantId != null && work.variants().stream().noneMatch(v -> v.id().equals(variantId))) {
            throw new NotFoundException("Élément introuvable dans cette œuvre.");
        }
        if (!admin && (code.startsWith("978") || code.startsWith("979"))) {
            refuseIfASourceKnows(code);
        }
        learnedBarcodes.save(code, new Learned(entityId, variantId), learnedBy);
    }

    private void refuseIfASourceKnows(String isbn) {
        for (EntityType type : entityTypeRepository.findAll()) {
            BarcodeLookup lookup = metadataSearchService.lookupDetailedByBarcode(type, isbn);
            if (lookup.candidate() != null) {
                throw new IllegalStateException("Ce livre est déjà reconnu : " + lookup.candidate().title() + ".");
            }
            if (!lookup.conclusive()) {
                throw new IllegalStateException("Une source n'a pas répondu pour ce livre, réessaie plus tard.");
            }
        }
    }

    private static MetadataCandidate candidate(Entity work, UUID variantId) {
        MetadataCandidate.Volume volume = work.variants().stream().filter(v -> v.id().equals(variantId)).findFirst()
                .map(LearnedBarcodeService::volume).orElse(null);
        return new MetadataCandidate(SOURCE, work.id().toString(), work.title(),
                work.attributes().get("coverImageUrl") instanceof String cover ? cover : null, work.attributes(), volume);
    }

    private static MetadataCandidate.Volume volume(Variant variant) {
        return new MetadataCandidate.Volume(variant.label(),
                variant.attributes().get("volumeNumber") instanceof Number number ? number.intValue() : null,
                variant.attributes().get("edition") instanceof String edition ? edition : null);
    }

    /** An EAN-8 or EAN-13 with a right check digit; a UPC-A becomes the EAN-13 it is. Empty for anything else. */
    static Optional<String> normalize(String barcode) {
        String digits = barcode == null ? "" : barcode.replaceAll("[\\s-]", "");
        if (!digits.matches("[0-9]{8}|[0-9]{12,13}")) {
            return Optional.empty();
        }
        String code = digits.length() == 12 ? "0" + digits : digits;
        int sum = 0;
        for (int i = 0; i < code.length(); i++) {
            // From the right: the check digit weighs 1, the next one 3, and so on.
            sum += (code.charAt(code.length() - 1 - i) - '0') * (i % 2 == 0 ? 1 : 3);
        }
        return sum % 10 == 0 ? Optional.of(code) : Optional.empty();
    }
}
