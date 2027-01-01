package com.iozycore.comic;

import com.iozycore.comic.bnf.BnfComics;
import com.iozycore.comic.bnf.ComicAlbum;
import com.iozycore.comic.bnf.ComicSources;
import com.iozycore.core.domain.catalog.Entity;
import com.iozycore.core.domain.catalog.EntityRepository;
import com.iozycore.core.domain.catalog.EntityType;
import com.iozycore.core.domain.catalog.EntityTypeRepository;
import com.iozycore.core.domain.catalog.Variant;
import com.iozycore.core.domain.catalog.VariantLabels;
import com.iozycore.core.domain.ownership.OwnershipAdded;
import com.iozycore.core.domain.work.DefaultWorkElements;
import com.iozycore.core.metadata.SourceUnavailableException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;

import java.time.Duration;
import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Gives a series of the catalogue every album it has, owned or not: this is its total, and what is missing.
 * At once when the series is added, then again every month for the new ones. What was typed is never touched,
 * and an album the source no longer gives stays.
 */
@Component
@Slf4j
public class ComicAlbumBackfill {

    private final EntityTypeRepository entityTypes;
    private final EntityRepository entities;
    private final BnfComics source;
    private final boolean enabled;
    private final int seriesPerRun;
    private final Duration pause;
    private final Duration refreshAfter;
    /** shortcut: forgotten at each start, so every series is read again a few at a time; keep it in a table past a few hundred series. */
    private final Map<UUID, Instant> readAt = new ConcurrentHashMap<>();

    public ComicAlbumBackfill(EntityTypeRepository entityTypes, EntityRepository entities, BnfComics source,
                              @Value("${iozycore.comic-albums.backfill.enabled:true}") boolean enabled,
                              @Value("${iozycore.comic-albums.backfill.series-per-run:10}") int seriesPerRun,
                              @Value("${iozycore.comic-albums.backfill.pause-ms:5000}") long pauseMs,
                              @Value("${iozycore.comic-albums.backfill.refresh-after-days:30}") long refreshAfterDays) {
        this.entityTypes = entityTypes;
        this.entities = entities;
        this.source = source;
        this.enabled = enabled;
        this.seriesPerRun = seriesPerRun;
        this.pause = Duration.ofMillis(pauseMs);
        this.refreshAfter = Duration.ofDays(refreshAfterDays);
    }

    /** In the same transaction as the add: the screen that showed the series has just had its albums read. */
    @EventListener
    public void onAdded(OwnershipAdded event) {
        series(event.entityId()).ifPresent(series -> source.known(idOf(series)).ifPresent(albums -> fill(series, albums)));
    }

    /** Scanned or imported: nothing was read yet, and an add never waits for a source. */
    @TransactionalEventListener(fallbackExecution = true)
    public void afterAdded(OwnershipAdded event) {
        if (enabled) {
            series(event.entityId()).filter(series -> source.known(idOf(series)).isEmpty())
                    .ifPresent(series -> Thread.startVirtualThread(() -> read(series.id())));
        }
    }

    @Scheduled(initialDelayString = "${iozycore.comic-albums.backfill.initial-delay-ms:360000}",
               fixedDelayString = "${iozycore.comic-albums.backfill.every-ms:3600000}")
    public void scheduled() {
        if (enabled) {
            run();
        }
    }

    /** A few series, the never read ones first; stops at the first silence. @return how many were read */
    int run() {
        EntityType type = entityTypes.findByCode(ComicSources.COMIC).filter(ComicSources.BNF::feeds).orElse(null);
        if (type == null) {
            return 0;
        }
        List<UUID> due = entities.findAllByType(type.id()).stream().filter(series -> BnfComics.isId(idOf(series))).map(Entity::id)
                .filter(id -> !readAt.containsKey(id) || readAt.get(id).plus(refreshAfter).isBefore(Instant.now()))
                .sorted(Comparator.comparing(readAt::get, Comparator.nullsFirst(Comparator.<Instant>naturalOrder())))
                .limit(seriesPerRun).toList();
        int read = 0;
        for (UUID id : due) {
            if (read > 0) {
                try {
                    Thread.sleep(pause);
                } catch (InterruptedException e) {
                    Thread.currentThread().interrupt();
                    return read;
                }
            }
            if (!read(id)) {
                return read;
            }
            read++;
        }
        return read;
    }

    /** @return false when the source did not answer: the next run tries again */
    private synchronized boolean read(UUID id) {
        try {
            Optional<Entity> series = series(id);
            if (series.isPresent()) {
                List<ComicAlbum> albums = source.albumsOf(idOf(series.get()));
                // Read again: the calls took seconds, and somebody may have typed meanwhile.
                series(id).ifPresent(fresh -> fill(fresh, albums));
            }
            readAt.put(id, Instant.now());
            return true;
        } catch (SourceUnavailableException e) {
            log.info("Albums not read for {}: {}", id, e.getMessage());
            return false;
        } catch (RuntimeException e) {
            // A background job must never take the application down with it, nor stay on one series.
            log.warn("Albums not kept for {}: {}", id, e.getMessage());
            readAt.put(id, Instant.now());
            return true;
        }
    }

    private Optional<Entity> series(UUID id) {
        return entityTypes.findByCode(ComicSources.COMIC).filter(ComicSources.BNF::feeds)
                .flatMap(type -> entities.findById(id).filter(work -> work.entityTypeId().equals(type.id())))
                .filter(work -> BnfComics.isId(idOf(work)));
    }

    private void fill(Entity series, List<ComicAlbum> albums) {
        boolean changed = false;
        for (ComicAlbum album : albums) {
            Optional<Variant> there = series.variants().stream()
                    .filter(variant -> Integer.valueOf(album.number()).equals(DefaultWorkElements.numberOf(variant.attributes()))).findFirst();
            if (there.isPresent()) {
                changed |= series.copyVariantFromSource(there.get().id(), album.attributes());
            } else {
                series.addVariant(VariantLabels.of(album.number(), null), album.attributes());
                changed = true;
            }
        }
        if (changed) {
            entities.save(series);
        }
    }

    private static String idOf(Entity series) {
        return series.attributes().get(BnfComics.ID) instanceof String id ? id : "";
    }
}
