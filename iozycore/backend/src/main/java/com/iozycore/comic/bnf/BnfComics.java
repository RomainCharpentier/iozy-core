package com.iozycore.comic.bnf;

import com.iozycore.core.domain.catalog.EntityType;
import com.iozycore.core.domain.catalog.EntityTypeRepository;
import com.iozycore.core.domain.shared.Barcodes;
import com.iozycore.core.domain.shared.TexteRecherche;
import com.iozycore.core.metadata.BarcodeLookup;
import com.iozycore.core.metadata.BarcodeMetadataProvider;
import com.iozycore.core.metadata.MetadataCandidate;
import com.iozycore.core.metadata.MetadataProvider;
import com.iozycore.core.metadata.SourceUnavailableException;
import com.iozycore.core.metadata.TtlCache;
import com.iozycore.core.metadata.general.BnfCodeTitles;
import com.iozycore.core.metadata.general.BnfRecords;
import com.iozycore.core.metadata.general.BnfRecords.BnfRecord;
import com.iozycore.core.metadata.general.OpenLibraryImages;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicLong;
import java.util.stream.Stream;

/** Comics at the BnF: a series by its title, its albums by its record, an album by its barcode. */
@Component
@Order(1)
@RequiredArgsConstructor
@Slf4j
public class BnfComics implements MetadataProvider, BarcodeMetadataProvider {

    /** The attribute that holds the record of a series. */
    public static final String ID = "bnfId";
    private static final String FRENCH = " and bib.language any \"fre\"";
    private static final String SETS = " and bib.recordtype any \"ens\"" + FRENCH;
    private static final String BOOKS = " and bib.recordtype any \"mon\"" + FRENCH;
    private static final int PAGE = 100;
    private static final int MAX_RESULTS = 20;
    private static final int MOST = 500;
    private static final long APART_MS = 1000;
    /** When the next call may leave. */
    private static final AtomicLong NEXT = new AtomicLong();

    private final EntityTypeRepository entityTypes;
    private final KnownAlbums shipped;
    private final TtlCache<String, List<ComicAlbum>> albums = new TtlCache<>(Duration.ofHours(24), 200);

    @Override
    public boolean supports(EntityType entityType) {
        return ComicSources.BNF.feeds(entityType);
    }

    /** It catalogues under the title sold in France. */
    @Override
    public boolean catalogsOriginalTitles() {
        return false;
    }

    /** One call to the BnF; the tests answer in its place. */
    BnfRecords.Page ask(String query, int start) {
        long now = System.currentTimeMillis();
        long turn = NEXT.updateAndGet(next -> Math.max(next, now) + APART_MS) - APART_MS;
        try {
            Thread.sleep(Math.max(0, turn - now));
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new SourceUnavailableException("The call to the BnF was interrupted");
        }
        return BnfRecords.searchPatiently(query, start, PAGE);
    }

    /** How many printings are read for one series: a page takes seconds, and the BnF refuses a caller in a hurry. */
    int most() {
        return MOST;
    }

    Map<String, String> covers(Collection<String> isbns) {
        return entityTypes.findByCode(ComicSources.COMIC).filter(ComicSources.OPEN_LIBRARY::feeds)
                .map(type -> OpenLibraryImages.coversOf(isbns)).orElse(Map.of());
    }

    @Override
    public List<MetadataCandidate> search(String query) {
        if (BnfRecords.words(query).isEmpty()) {
            return List.of();
        }
        List<ComicSeries> series = ComicSeries.among(ask(titled(query) + SETS, 1).records());
        List<String> known = series.stream().map(one -> ComicSeries.key(one.title())).toList();
        // The exact series is there: an album of the same name would only be one of its special editions.
        List<ComicSeries> alone = known.contains(ComicSeries.key(query)) ? List.of()
                : ComicSeries.oneShots(ask(titled(query) + BOOKS, 1).records()).stream()
                .filter(one -> !known.contains(ComicSeries.key(one.title()))).toList();
        return Stream.concat(series.stream(), alone.stream())
                .sorted(Comparator.comparing(one -> !ComicSeries.key(one.title()).equals(ComicSeries.key(query)))).limit(MAX_RESULTS).map(one -> candidate(one, null)).toList();
    }

    /** The one of the first album that has one, when its albums are known without any call. */
    @Override
    public Map<String, String> covers(List<Map<String, Object>> works) {
        Map<String, String> covers = new HashMap<>();
        works.stream().map(work -> String.valueOf(work.get(ID))).forEach(id -> known(id).orElse(List.of()).stream()
                .map(ComicAlbum::coverUrl).filter(Objects::nonNull).findFirst().ifPresent(url -> covers.put(id, url)));
        return covers;
    }

    /** The cover of a series is the one of its first album. */
    @Override
    public Map<String, Object> details(Map<String, Object> attributes) {
        if (!(attributes.get(ID) instanceof String id) || !isId(id)) {
            return Map.of();
        }
        Map<String, Object> details = new HashMap<>();
        for (ComicAlbum album : albumsOf(id)) {
            details.putIfAbsent("publisher", album.publisher());
            if (album.coverUrl() != null) {
                details.putIfAbsent("coverImageUrl", album.coverUrl());
            }
        }
        details.values().removeIf(""::equals);
        return details;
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
        Optional<MetadataCandidate> known = shipped.lookup(code);
        if (known.isPresent()) {
            return BarcodeLookup.found(known.get());
        }
        try {
            BnfRecord album = ask(BnfCodeTitles.byCode(code), 1).records().stream().filter(ComicSeries::isComic).findFirst().orElse(null);
            if (album == null) {
                return BarcodeLookup.absent();
            }
            return BarcodeLookup.found(candidate(seriesOf(album).orElseGet(() -> alone(album)), album));
        } catch (SourceUnavailableException e) {
            log.warn("Comic not read at the BnF: {}", e.getMessage());
            return BarcodeLookup.unavailable();
        }
    }

    /** What was read less than a day ago, or is shipped with the app, without any call. */
    public Optional<List<ComicAlbum>> known(String id) {
        return albums.get(id).or(() -> Optional.of(shipped.of(id)).filter(albums -> !albums.isEmpty()));
    }

    /**
     * @param id the record of a series, or of an album that is alone
     * @throws SourceUnavailableException when the BnF does not answer, for a series that is not shipped
     */
    public List<ComicAlbum> albumsOf(String id) {
        if (!isId(id)) {
            return List.of();
        }
        return albums.get(id).orElseGet(() -> {
            List<ComicAlbum> read;
            try {
                read = shipped.completing(id, read(id));
            } catch (SourceUnavailableException e) {
                if (shipped.of(id).isEmpty()) {
                    throw e;
                }
                log.warn("The shipped albums, without the BnF: {}", e.getMessage());
                return shipped.of(id);
            }
            albums.put(id, read);
            return read;
        });
    }

    public static boolean isId(String id) {
        return id != null && id.matches("cb\\d{8}[0-9a-z]");
    }

    private List<ComicAlbum> read(String id) {
        BnfRecord record = ask("bib.persistentid any \"ark:/12148/" + id + "\"", 1).records().stream().findFirst().orElse(null);
        if (record == null) {
            return List.of();
        }
        ComicSeries series = ComicSeries.among(ask(titled(ComicSeries.key(record.title())) + SETS, 1).records()).stream()
                .filter(one -> one.has(id)).findFirst().orElse(null);
        if (series == null) {
            return withCovers(alone(record).albums(List.of()));
        }
        return withCovers(series.albums(printings(series)));
    }

    /** A comic told in one album, with its other printings: whichever is scanned, it is one work. */
    private ComicSeries alone(BnfRecord album) {
        return ComicSeries.oneShots(ask(titled(album.title()) + BOOKS, 1).records()).stream().filter(one -> one.has(album.id()))
                .findFirst().orElse(new ComicSeries(album.title(), album.id(), List.of(album), true));
    }

    /**
     * The authors are only added to the question when its answer is too long to be read: they are the ones of the
     * first albums, and the series goes on without them (Spirou lost the twelve albums of Fournier and Nic Broca).
     */
    private List<BnfRecord> printings(ComicSeries series) {
        String query = titled(ComicSeries.key(series.title())) + BOOKS;
        BnfRecords.Page page = ask(query, 1);
        if (page.total() > most() && !series.authors().isEmpty()) {
            query += " and bib.author any \"" + BnfRecords.words(String.join(" ", series.authors())) + "\"";
            page = ask(query, 1);
        }
        List<BnfRecord> found = new ArrayList<>(page.records());
        for (int start = PAGE + 1; start <= Math.min(page.total(), most()); start += PAGE) {
            found.addAll(ask(query, start).records());
        }
        return found;
    }

    /** Open Library is asked once, for the albums the BnF has no image of. It may be silent: the albums stay. */
    private List<ComicAlbum> withCovers(List<ComicAlbum> albums) {
        List<String> isbns = albums.stream().filter(album -> album.coverUrl() == null).flatMap(album -> album.codes().stream()).toList();
        try {
            Map<String, String> covers = covers(isbns);
            return albums.stream().map(album -> album.coverUrl() != null ? album : album.codes().stream().map(covers::get)
                    .filter(url -> url != null).findFirst().map(album::withCover).orElse(album)).toList();
        } catch (SourceUnavailableException e) {
            log.warn("No cover from Open Library: {}", e.getMessage());
            return albums;
        }
    }

    private Optional<ComicSeries> seriesOf(BnfRecord album) {
        if (album.series().isEmpty()) {
            return Optional.empty();
        }
        List<ComicSeries> series = ComicSeries.among(ask(titled(ComicSeries.key(album.series())) + SETS, 1).records());
        return series.stream().filter(one -> one.has(album.seriesId())).findFirst()
                .or(() -> album.number() == null ? Optional.empty()
                        : series.stream().filter(one -> ComicSeries.key(one.title()).equals(ComicSeries.key(album.series()))).findFirst());
    }

    static String titled(String title) {
        // "Orcs & gobelins" does not hold the word "et", and the other words are enough.
        return "bib.title all \"" + BnfRecords.words(TexteRecherche.normaliser(title)).replace(" et ", " ") + "\"";
    }

    private MetadataCandidate candidate(ComicSeries series, BnfRecord album) {
        Map<String, Object> attributes = new HashMap<>();
        attributes.put(ID, series.id());
        attributes.put("author", String.join(", ", series.authors().stream().limit(2).toList()));
        attributes.put("publisher", series.publisher());
        // The record of "XIII" says 2003, one of its albums 1991.
        attributes.put("startYear", shipped.startYear(series.id()).orElse(series.startYear()));
        attributes.values().removeIf(""::equals);
        Integer number = series.alone() ? Integer.valueOf(1) : album == null ? null : album.number();
        return new MetadataCandidate(BnfCodeTitles.CODE, series.id(), series.title(), album == null ? null : album.coverUrl(), attributes,
                album == null ? null : new MetadataCandidate.Volume(album.title(), number, null));
    }
}
