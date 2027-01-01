package com.iozycore.manga;

import com.iozycore.core.domain.catalog.Entity;
import com.iozycore.core.domain.catalog.EntityRepository;
import com.iozycore.core.domain.catalog.EntityType;
import com.iozycore.core.domain.catalog.EntityTypeRepository;
import com.iozycore.core.domain.catalog.Variant;
import com.iozycore.core.metadata.CoverImageCheck;
import com.iozycore.core.domain.shared.TexteRecherche;
import com.iozycore.manga.metadata.CoversByIsbn;
import com.iozycore.manga.metadata.RelatedSeriesService;
import com.iozycore.manga.metadata.StoredVolumeSearch;
import com.iozycore.manga.metadata.StoredVolumeSearchKey;
import com.iozycore.manga.metadata.VolumeSearchCacheRepository;
import com.iozycore.manga.metadata.TomeSearchService;
import com.iozycore.manga.metadata.VolumeCandidate;
import com.iozycore.manga.metadata.VolumeSearchResult;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/**
 * Fills the missing covers of the manga volumes, by itself.
 *
 * <h2>Why a job, when a button already exists</h2>
 * A volume added by its number, from a photo of the shelf, or while a
 * provider was down has no cover: the grid of a series then shows numbers
 * where the shelf should show spines. "Retrouver les jaquettes manquantes"
 * (Ma collection, on the manga shelf) fixes it, but it has to be pressed,
 * and the measurement of 2026-10-31 on a real collection found 81 volumes
 * out of 96 without a cover: nobody presses it. The catalogue now does the
 * same work on its own, a little after each start and then every hour, as
 * long as volumes miss a cover.
 *
 * <h2>The same rules as the button</h2>
 * The covers come from the volume searches (BnF first, then Google Books,
 * see {@link TomeSearchService}), served from the cache when fresh. A volume
 * gets the cover of the candidate with the SAME number in the SAME edition
 * (see {@link TomeSearchService#ofOneEdition}). Never an invented match: a
 * number absent from the search stays without a cover. A cover that the search
 * files under another edition is replaced, or removed when its own has none. A cover that a {@link CoverImageCheck} refuses (a dead
 * BnF address) is not written - the same rule as the manual merge; the ISBN
 * of the volume is then asked to {@link CoversByIsbn}.
 *
 * <h2>Gentle with the providers</h2>
 * A bounded number of series per run, the ones with missing covers only, a
 * pause between two series, and the run stops at the first series that gets
 * nothing while a provider is silent, after keeping what it got. Not at the
 * first silent provider, unlike the night refresh of the release calendar
 * ({@link MangaReleaseRefresh}): Google Books at its daily quota is the
 * usual state of an instance, and the covers come from the BnF - stopping
 * there would fill one series a day. The catalogue is shared, so this runs
 * outside any session, like that refresh.
 *
 * <h2>The volumes nobody catalogued</h2>
 * A series never searched is searched too, once (owner, 2026-12-10): the
 * stored result gives the covers of the volumes it misses, which the work page
 * shows faded (see MangaWorkElements). Only a series with an author: a row
 * stored without one is never lent (Batch 126).
 */
@Component
@Slf4j
public class MangaCoverBackfill {

    private static final String MANGA = "MANGA";
    static final String COVER_IMAGE_URL = "coverImageUrl";
    private static final String VOLUME_NUMBER = "volumeNumber";
    private static final String EDITION = "edition";
    private static final String MANGAKA = "mangaka";

    private final EntityTypeRepository entityTypeRepository;
    private final EntityRepository entityRepository;
    private final TomeSearchService tomeSearchService;
    private final RelatedSeriesService relatedSeriesService;
    private final List<CoverImageCheck> coverChecks;
    private final CoversByIsbn coversByIsbn;
    private final VolumeSearchCacheRepository volumeSearchCacheRepository;
    private final boolean enabled;
    private final int seriesPerRun;
    private final Duration pause;

    @Autowired
    public MangaCoverBackfill(EntityTypeRepository entityTypeRepository, EntityRepository entityRepository,
                              TomeSearchService tomeSearchService, RelatedSeriesService relatedSeriesService,
                              List<CoverImageCheck> coverChecks, CoversByIsbn coversByIsbn,
                              VolumeSearchCacheRepository volumeSearchCacheRepository,
                              @Value("${iozycore.covers.backfill.enabled:true}") boolean enabled,
                              @Value("${iozycore.covers.backfill.series-per-run:25}") int seriesPerRun,
                              @Value("${iozycore.covers.backfill.pause-ms:1500}") long pauseMs) {
        this(entityTypeRepository, entityRepository, tomeSearchService, relatedSeriesService, coverChecks,
                coversByIsbn, volumeSearchCacheRepository, enabled, seriesPerRun, Duration.ofMillis(pauseMs));
    }

    MangaCoverBackfill(EntityTypeRepository entityTypeRepository, EntityRepository entityRepository,
                       TomeSearchService tomeSearchService, RelatedSeriesService relatedSeriesService,
                       List<CoverImageCheck> coverChecks, CoversByIsbn coversByIsbn,
                       VolumeSearchCacheRepository volumeSearchCacheRepository, boolean enabled, int seriesPerRun, Duration pause) {
        this.entityTypeRepository = entityTypeRepository;
        this.entityRepository = entityRepository;
        this.tomeSearchService = tomeSearchService;
        this.relatedSeriesService = relatedSeriesService;
        this.coverChecks = coverChecks;
        this.coversByIsbn = coversByIsbn;
        this.volumeSearchCacheRepository = volumeSearchCacheRepository;
        this.enabled = enabled;
        this.seriesPerRun = seriesPerRun;
        this.pause = pause;
    }

    /** What one run did. */
    public record Result(int seriesSearched, int coversSet, boolean stoppedOnUnavailable) {
    }

    /** A little after each start, then every hour: a run stops early when a
     *  source drops the connection (the BnF does, after a burst), and the
     *  next one picks up where it stopped. With nothing missing, a run is
     *  one database read (see application.yml). */
    @Scheduled(initialDelayString = "${iozycore.covers.backfill.initial-delay-ms:120000}",
               fixedDelayString = "${iozycore.covers.backfill.every-ms:3600000}")
    public void scheduled() {
        if (!enabled) {
            return;
        }
        try {
            Result result = run();
            log.info("Cover backfill: {} series searched, {} covers set{}", result.seriesSearched(), result.coversSet(),
                    result.stoppedOnUnavailable() ? ", stopped on a silent provider" : "");
        } catch (RuntimeException e) {
            // A background job must never take the application down with it.
            log.warn("Cover backfill failed: {}", e.getMessage());
        }
    }

    public Result run() {
        Optional<EntityType> manga = entityTypeRepository.findByCode(MANGA);
        if (manga.isEmpty()) {
            return new Result(0, 0, false);
        }
        EntityType type = manga.get();
        int searched = 0;
        int set = 0;
        Set<String> searchedKeys = volumeSearchCacheRepository.findKeysByEntityTypeId(type.id()).stream()
                .map(StoredVolumeSearchKey::key).collect(Collectors.toSet());
        for (Entity entity : entityRepository.findAllByType(type.id())) {
            List<Variant> missing = volumesWithoutCover(entity);
            String author = authorOf(entity);
            boolean neverSearched = !author.isBlank() && !TomeSearchService.nobodyToAsk(type) && !searchedKeys.contains(StoredVolumeSearch.key(
                    TexteRecherche.normaliser(entity.title()), TexteRecherche.normaliser(author)));
            if (missing.isEmpty() && !neverSearched) {
                continue;
            }
            if (searched >= seriesPerRun) {
                break;
            }
            if (searched > 0) {
                attendre();
            }
            searched++;
            List<String> excluded = relatedSeriesService.findExcludedTitleFragments(type, textOf(entity, "malId"),
                    Optional.ofNullable(textOf(entity, "titleEnglish")).orElse(textOf(entity, "originalTitle")),
                    textOf(entity, "titleRomaji"));
            VolumeSearchResult result = tomeSearchService.searchVolumes(type, entity.title(), authorOf(entity), false,
                    excluded, totalVolumesOf(entity), textOf(entity, "malId"));
            set += apply(type, entity, missing, result.volumes());
            if (result.providerUnavailable() && result.volumes().isEmpty()) {
                // A silent provider stops the run only once nothing comes
                // back at all: Google Books at its daily quota is the usual
                // case (measured on 2026-10-31), and the covers come from the
                // BnF anyway. Volumes that came back without a cover are an
                // answer (the BnF has no image for old printings), not a
                // silence - stopping there blocked every run on the same
                // series. An empty search while a source was silent is the
                // sign that the useful source is down; the rest waits for the
                // next run rather than hammering it.
                return new Result(searched, set, true);
            }
        }
        return new Result(searched, set, false);
    }

    /**
     * Writes the matching covers, once, and says how many. On a fresh read of the series: the list
     * was read at the start of the run, minutes ago, and saving that copy would bring back a series
     * merged meanwhile, or remove the volumes it just received.
     */
    private int apply(EntityType type, Entity entity, List<Variant> missing, List<VolumeCandidate> candidates) {
        Map<UUID, String> covers = new LinkedHashMap<>();
        Map<UUID, String> isbnWithoutCover = new LinkedHashMap<>();
        for (Variant variant : entity.variants()) {
            boolean borrowed = coverOfAnotherEdition(candidates, variant);
            if (!borrowed && !missing.contains(variant)) {
                continue;
            }
            Optional<String> url = bestMatch(candidates, variant).map(VolumeCandidate::imageUrl)
                    .filter(found -> coverChecks.stream().allMatch(check -> check.estUtilisable(found)));
            if (url.isPresent() || borrowed) {
                covers.put(variant.id(), url.orElse(""));
            }
            if (url.isEmpty()) {
                isbnOf(candidates, variant).ifPresent(isbn -> isbnWithoutCover.put(variant.id(), isbn));
            }
        }
        if (!isbnWithoutCover.isEmpty()) {
            Map<String, String> found = coversByIsbn.coversOf(type, isbnWithoutCover.values());
            isbnWithoutCover.forEach((variantId, isbn) -> {
                if (found.containsKey(isbn)) {
                    covers.put(variantId, found.get(isbn));
                }
            });
        }
        Entity fresh = covers.isEmpty() ? null : entityRepository.findById(entity.id()).orElse(null);
        if (fresh == null) {
            return 0;
        }
        int set = 0;
        for (Variant variant : List.copyOf(fresh.variants())) {
            // Still the cover read at the start: one chosen by hand meanwhile stays.
            if (covers.containsKey(variant.id()) && (coverOf(variant).isBlank() || coverOfAnotherEdition(candidates, variant))) {
                if (fresh.copyVariantFromSource(variant.id(), Map.of(COVER_IMAGE_URL, covers.get(variant.id())))) {
                    set++;
                }
            }
        }
        if (set > 0) {
            entityRepository.save(fresh);
        }
        return set;
    }

    /** Did an older search lend this volume the cover of another edition? Only said when its own edition is known. */
    private static boolean coverOfAnotherEdition(List<VolumeCandidate> candidates, Variant variant) {
        String cover = coverOf(variant);
        String edition = VolumeCandidate.editionKey(editionOf(variant));
        if (cover.isBlank() || candidates.stream().noneMatch(c -> VolumeCandidate.editionKey(c.edition()).equals(edition))) {
            return false;
        }
        List<VolumeCandidate> withThisCover = candidates.stream().filter(c -> cover.equals(c.imageUrl())).toList();
        return !withThisCover.isEmpty()
                && withThisCover.stream().noneMatch(c -> VolumeCandidate.editionKey(c.edition()).equals(edition));
    }

    private static String coverOf(Variant variant) {
        return variant.attributes().get(COVER_IMAGE_URL) instanceof String url ? url : "";
    }

    /** Same rule as the web's findBestCoverMatch: same number, in one single edition. */
    static Optional<VolumeCandidate> bestMatch(List<VolumeCandidate> candidates, Variant variant) {
        return sameVolume(candidates, variant).filter(c -> c.imageUrl() != null && !c.imageUrl().isBlank()).findFirst();
    }

    private static Optional<String> isbnOf(List<VolumeCandidate> candidates, Variant variant) {
        return sameVolume(candidates, variant).map(VolumeCandidate::isbnNormalise).filter(Objects::nonNull).findFirst();
    }

    private static Stream<VolumeCandidate> sameVolume(List<VolumeCandidate> candidates, Variant variant) {
        Integer number = volumeNumberOf(variant);
        return number == null ? Stream.empty() : TomeSearchService.ofOneEdition(candidates, editionOf(variant)).stream()
                .filter(c -> c.volumeNumber() == number);
    }

    /** The volumes of a series that carry a number but no cover. */
    static List<Variant> volumesWithoutCover(Entity entity) {
        List<Variant> missing = new ArrayList<>();
        for (Variant variant : entity.variants()) {
            if (coverOf(variant).isBlank() && volumeNumberOf(variant) != null) {
                missing.add(variant);
            }
        }
        return missing;
    }

    private void attendre() {
        try {
            Thread.sleep(pause.toMillis());
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }

    static String authorOf(Entity entity) {
        String mangaka = textOf(entity, MANGAKA);
        return mangaka == null ? "" : mangaka;
    }

    private static String textOf(Entity entity, String key) {
        Object value = entity.attributes().get(key);
        return value instanceof String text && !text.isBlank() ? text : null;
    }

    private static Integer totalVolumesOf(Entity entity) {
        Object value = entity.attributes().get("totalVolumes");
        return value instanceof Number number && number.intValue() > 0 ? number.intValue() : null;
    }

    static String editionOf(Variant variant) {
        Object value = variant.attributes().get(EDITION);
        return value instanceof String s ? s.trim() : "";
    }

    /** The attributes are an untyped bag: the number arrives as a number from one provider, as text from another. */
    static Integer volumeNumberOf(Variant variant) {
        Object value = variant.attributes().get(VOLUME_NUMBER);
        if (value instanceof Number number) {
            return number.intValue();
        }
        if (value instanceof String text) {
            try {
                return Integer.parseInt(text.trim());
            } catch (NumberFormatException e) {
                return null;
            }
        }
        return null;
    }
}
