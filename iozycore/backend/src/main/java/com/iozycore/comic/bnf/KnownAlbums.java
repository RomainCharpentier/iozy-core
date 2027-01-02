package com.iozycore.comic.bnf;

import com.iozycore.core.metadata.MetadataCandidate;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.TreeMap;
import java.util.stream.Collectors;

/**
 * The albums of the common series, shipped with the app: numbers, titles, years and barcodes read at the BnF
 * (catalogue/known-comics.json, built by KnownComicsBuilder). Shown while the BnF answers, and when it does not.
 */
@Component
public class KnownAlbums {

    private record Series(String id, String title, Map<String, Object> attributes, List<ComicAlbum> albums, boolean whole) {
    }

    private record Book(Series series, ComicAlbum album) {
    }

    private final Map<String, Series> byId = new HashMap<>();
    private final Map<String, Book> byCode = new HashMap<>();

    public KnownAlbums() {
        this(shipped());
    }

    KnownAlbums(JsonNode file) {
        file.properties().forEach(line -> {
            String id = line.getKey();
            Map<String, Object> attributes = new HashMap<>(Map.of(BnfComics.ID, id));
            for (String key : List.of("author", "publisher", "startYear")) {
                if (line.getValue().has(key)) {
                    attributes.put(key, line.getValue().path(key).asString());
                }
            }
            List<ComicAlbum> albums = new ArrayList<>();
            Series series = new Series(id, line.getValue().path("title").asString(), attributes, albums, line.getValue().path("whole").asBoolean(false));
            for (JsonNode one : line.getValue().path("albums")) {
                List<String> codes = new ArrayList<>();
                one.path("codes").forEach(code -> codes.add(code.asString()));
                ComicAlbum album = new ComicAlbum(one.path("number").asInt(), one.path("title").asString(""), List.copyOf(codes),
                        one.path("year").asString(""), one.path("publisher").asString(""), one.path("cover").asString(null));
                albums.add(album);
                codes.forEach(code -> byCode.put(code, new Book(series, album)));
            }
            byId.put(id, series);
        });
    }

    private static JsonNode shipped() {
        try (InputStream file = KnownAlbums.class.getResourceAsStream("/catalogue/known-comics.json")) {
            return new ObjectMapper().readTree(file);
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    public List<ComicAlbum> of(String id) {
        return Optional.ofNullable(byId.get(id)).map(Series::albums).orElse(List.of());
    }

    Optional<String> startYear(String id) {
        return Optional.ofNullable(byId.get(id)).map(series -> (String) series.attributes().get("startYear"));
    }

    /**
     * What the BnF answered today, with the albums and the barcodes it does not give. The shipped numbers were checked: an
     * album the BnF puts elsewhere ("Achille Talon" is one or two off) stays where it is. A list marked as whole takes none:
     * the BnF mixes "Le Troisième Testament" with the books of a church.
     */
    List<ComicAlbum> completing(String id, List<ComicAlbum> read) {
        if (byId.containsKey(id) && byId.get(id).whole()) {
            return of(id);
        }
        Map<Integer, ComicAlbum> albums = new TreeMap<>();
        of(id).forEach(album -> albums.put(album.number(), album));
        Set<String> titles = of(id).stream().map(album -> ComicSeries.key(album.title())).filter(title -> !title.isEmpty()).collect(Collectors.toSet());
        for (ComicAlbum live : read) {
            ComicAlbum shipped = albums.get(live.number());
            if (shipped == null && !titles.contains(ComicSeries.key(live.title()))) {
                albums.put(live.number(), live);
            } else if (shipped != null && ComicSeries.sameTitle(shipped, live)) {
                // Its barcodes were checked too: the BnF gives the one of a book of three albums to the first of them.
                albums.put(live.number(), shipped.codes().isEmpty() ? live
                        : new ComicAlbum(live.number(), live.title(), shipped.codes(), live.year(), live.publisher(), live.coverUrl()));
            }
        }
        return List.copyOf(albums.values());
    }

    /** @param code a normalized barcode */
    Optional<MetadataCandidate> lookup(String code) {
        return Optional.ofNullable(byCode.get(code)).map(book -> new MetadataCandidate("IOZYCORE", book.series().id(), book.series().title(),
                book.album().coverUrl(), book.series().attributes(), new MetadataCandidate.Volume(book.album().title(), book.album().number(), null)));
    }
}
