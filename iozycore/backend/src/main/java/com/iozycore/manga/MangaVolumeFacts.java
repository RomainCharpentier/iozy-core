package com.iozycore.manga;

import com.iozycore.core.domain.catalog.Entity;
import com.iozycore.core.domain.catalog.EntityRepository;
import com.iozycore.core.domain.catalog.EntityType;
import com.iozycore.core.domain.catalog.EntityTypeRepository;
import com.iozycore.core.domain.catalog.Variant;
import com.iozycore.core.domain.shared.Barcodes;
import com.iozycore.core.domain.shared.TexteRecherche;
import com.iozycore.manga.metadata.KnownVolumes;
import com.iozycore.manga.metadata.StoredVolumeSearch;
import com.iozycore.manga.metadata.TomeSearchService;
import com.iozycore.manga.metadata.VolumeCandidate;
import com.iozycore.manga.metadata.VolumeSearchCacheRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Gives each volume of the catalogue its ISBN and its release date, from the stored volume searches: the
 * searches already found them, and the volume never kept them. Reads the database only, no provider. A series not
 * read yet takes them from the volumes shipped with the app: the BnF can take days to answer for a long one.
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class MangaVolumeFacts {

    private final EntityTypeRepository entityTypeRepository;
    private final EntityRepository entityRepository;
    private final VolumeSearchCacheRepository volumeSearchCacheRepository;
    private final KnownVolumes knownVolumes;

    /** After the cover backfill of the same hour, which may have read a series again. */
    @Scheduled(initialDelayString = "${iozycore.covers.facts.initial-delay-ms:60000}",
               fixedDelayString = "${iozycore.covers.facts.every-ms:900000}")
    public void scheduled() {
        try {
            int completed = run();
            if (completed > 0) {
                log.info("Volume facts: {} volumes completed", completed);
            }
        } catch (RuntimeException e) {
            // A background job must never take the application down with it.
            log.warn("Volume facts failed: {}", e.getMessage());
        }
    }

    /** @return the number of volumes that changed */
    public int run() {
        EntityType type = entityTypeRepository.findByCode("MANGA").orElse(null);
        if (type == null) {
            return 0;
        }
        List<Entity> works = entityRepository.findAllByType(type.id());
        Map<String, StoredVolumeSearch> storedByKey = volumeSearchCacheRepository
                .findAllByEntityTypeIdAndSeriesTitleIn(type.id(), works.stream()
                        .map(work -> TexteRecherche.normaliser(work.title())).collect(Collectors.toSet()))
                .stream()
                // A row without author may be a homonym, one of an older chain may misfile an edition.
                .filter(stored -> !stored.author().isBlank() && (TomeSearchService.nobodyToAsk(type)
                        || stored.chainVersion() == TomeSearchService.CHAIN_VERSION))
                .collect(Collectors.toMap(StoredVolumeSearch::key, Function.identity(), (a, b) -> a));
        int completed = 0;
        for (Entity work : works) {
            StoredVolumeSearch stored = storedByKey.get(StoredVolumeSearch.key(TexteRecherche.normaliser(work.title()),
                    TexteRecherche.normaliser(MangaCoverBackfill.authorOf(work))));
            Map<UUID, Map<String, Object>> facts = factsOf(work, stored != null ? stored.volumes()
                    : knownVolumes.supports(type) ? knownVolumes.volumesOf(work.attributes().get("malId")) : List.of());
            int changed = write(work, facts);
            if (changed == 0) {
                continue;
            }
            // Written on a fresh read: the list is a few seconds old, and a volume may have been added meanwhile.
            Entity fresh = entityRepository.findById(work.id()).orElse(null);
            if (fresh != null) {
                facts.keySet().retainAll(fresh.variants().stream().map(Variant::id).collect(Collectors.toSet()));
                write(fresh, facts);
                entityRepository.save(fresh);
                completed += changed;
            }
        }
        return completed;
    }

    private static int write(Entity work, Map<UUID, Map<String, Object>> facts) {
        int changed = 0;
        for (Map.Entry<UUID, Map<String, Object>> volume : facts.entrySet()) {
            if (work.copyVariantFromSource(volume.getKey(), volume.getValue())) {
                changed++;
            }
        }
        return changed;
    }

    static Map<UUID, Map<String, Object>> factsOf(Entity work, List<VolumeCandidate> candidates) {
        Map<String, Map<Integer, VolumeCandidate>> byEdition = new HashMap<>();
        Map<String, Integer> uses = new HashMap<>();
        for (VolumeCandidate candidate : candidates) {
            byEdition.computeIfAbsent(VolumeCandidate.editionKey(candidate.edition()), key -> new HashMap<>())
                    .putIfAbsent(candidate.volumeNumber(), candidate);
            code(candidate).ifPresent(code -> uses.merge(code, 1, Integer::sum));
        }
        Map<Integer, VolumeCandidate> ofTheUnnamed = onlyEditionHolding(byEdition, work);
        Map<UUID, Map<String, Object>> facts = new HashMap<>();
        for (Variant variant : work.variants()) {
            String edition = MangaCoverBackfill.editionOf(variant);
            VolumeCandidate found = (edition.isEmpty() ? ofTheUnnamed
                    : byEdition.getOrDefault(VolumeCandidate.editionKey(edition), Map.of()))
                    .get(MangaCoverBackfill.volumeNumberOf(variant));
            if (found == null) {
                continue;
            }
            Map<String, Object> known = new HashMap<>();
            // A code that two volumes share is an error of a source: it names neither.
            code(found).filter(code -> uses.get(code) == 1).ifPresent(code -> known.put(Barcodes.ATTRIBUTE, code));
            if (found.releaseDate() != null && !found.releaseDate().isBlank()) {
                known.put("releaseDate", found.releaseDate());
            }
            if (!known.isEmpty()) {
                facts.put(variant.id(), known);
            }
        }
        return facts;
    }

    /** Volumes catalogued without an edition belong to one only if it alone holds all their numbers. */
    private static Map<Integer, VolumeCandidate> onlyEditionHolding(Map<String, Map<Integer, VolumeCandidate>> byEdition,
                                                                    Entity work) {
        Set<Integer> numbers = work.variants().stream().filter(v -> MangaCoverBackfill.editionOf(v).isEmpty())
                .map(MangaCoverBackfill::volumeNumberOf).filter(java.util.Objects::nonNull).collect(Collectors.toSet());
        List<Map<Integer, VolumeCandidate>> holding = byEdition.values().stream()
                .filter(volumes -> volumes.keySet().containsAll(numbers)).toList();
        return holding.size() == 1 ? holding.get(0) : Map.of();
    }

    private static Optional<String> code(VolumeCandidate candidate) {
        return Barcodes.normalize(candidate.isbn());
    }
}
