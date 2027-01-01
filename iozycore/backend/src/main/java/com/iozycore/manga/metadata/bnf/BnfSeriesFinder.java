package com.iozycore.manga.metadata.bnf;

import com.iozycore.core.metadata.SourceUnavailableException;
import com.iozycore.core.metadata.TtlCache;
import com.iozycore.core.metadata.general.BnfRecords;
import com.iozycore.core.metadata.general.BnfRecords.BnfRecord;
import com.iozycore.manga.metadata.FrenchSeries;
import com.iozycore.manga.metadata.SeriesNames;
import com.iozycore.manga.metadata.anilist.AniListMetadataProvider;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.text.Normalizer;
import java.time.Duration;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/**
 * A manga found at the BnF from all its names. A query by title wants the exact words: "Houseki no Kuni" finds
 * nothing, its volumes are "L'ère des cristaux" and do not say the original title. So we read the books of its
 * authors, and keep the series that bears one of the names AniList knows. Measured on 209 popular series: 111 had
 * no volume, this finds 51 of them, and the BnF has no book of nearly all the others.
 */
@Component
@RequiredArgsConstructor
class BnfSeriesFinder {

    private static final String FRENCH_BOOKS = " and bib.doctype any \"a\" and bib.language any \"fre\"";
    private static final int PAGE = 100;
    /** Above this, the query is too wide to be the books of a few people. */
    private static final int MOST_RECORDS = 300;
    private static final int MOST_TITLES = 8;
    private static final int MOST_AUTHORS = 6;

    private final AniListMetadataProvider aniList;
    /** "Not sold in France" is kept too: each answer costs up to four calls. */
    private final TtlCache<String, Optional<FrenchSeries>> found = new TtlCache<>(Duration.ofHours(24), 1000);

    /** @throws SourceUnavailableException when AniList or the BnF did not answer */
    Optional<FrenchSeries> find(String malId) {
        return found.get(malId).orElseGet(() -> {
            Optional<FrenchSeries> series = aniList.namesOf(malId).flatMap(this::find);
            found.put(malId, series);
            return series;
        });
    }

    Optional<FrenchSeries> find(SeriesNames names) {
        List<String> titles = names.titles().stream().filter(title -> key(title).length() > 3).limit(MOST_TITLES).toList();
        // "Kousuke Oono" as AniList writes it, and "Kosuke Ono" as the BnF may.
        List<String> authors = names.authors().stream()
                .flatMap(author -> Stream.of(author, BnfVolumeSearchProvider.sansVoyellesLongues(author).replaceAll("(?i)oo", "o")))
                .distinct().limit(MOST_AUTHORS).toList();
        if (titles.isEmpty()) {
            return Optional.empty();
        }
        if (!authors.isEmpty()) {
            Optional<List<BnfRecord>> theirBooks = booksOf(authors);
            Optional<FrenchSeries> series = match(theirBooks.orElseGet(
                    () -> records(any("title", titles) + " and " + any("author", authors)).orElse(List.of())), names.titles(),
                    theirBooks.isPresent());
            if (series.isPresent()) {
                return series;
            }
        }
        // The BnF may write the author in its own way. One word alone ("Veil") would find other books, and
        // "Can You Keep a Secret?" is an English novel too.
        List<String> longTitles = titles.stream().filter(title -> title.trim().contains(" ")).toList();
        return longTitles.isEmpty() ? Optional.empty()
                : match(records(any("title", longTitles)).orElse(List.of()).stream()
                        .filter(book -> "jpn".equals(book.original())).toList(), names.titles(), false);
    }

    /** Empty when there are too many, or so many that the BnF does not answer in time: Ikegami and Buronson together. */
    private Optional<List<BnfRecord>> booksOf(List<String> authors) {
        try {
            return records(any("author", authors));
        } catch (SourceUnavailableException e) {
            return Optional.empty();
        }
    }

    private static String any(String field, List<String> values) {
        return values.stream().map(value -> "bib." + field + " all \"" + BnfRecords.words(value) + "\"")
                .collect(Collectors.joining(" or ", "(", ")"));
    }

    /** Empty when there are too many. */
    Optional<List<BnfRecord>> records(String query) {
        List<BnfRecord> records = new ArrayList<>();
        int total = 1;
        for (int start = 1; start <= total; start += PAGE) {
            BnfRecords.Page page = BnfRecords.searchPatiently(query + FRENCH_BOOKS, start, PAGE);
            total = page.total();
            if (total > MOST_RECORDS) {
                return Optional.empty();
            }
            records.addAll(page.records());
        }
        return Optional.of(records);
    }

    /**
     * The name that most matching books bear. "Fairy tail" + "100 years quest" is named with its subtitle, as "Fairy
     * tail" is another series; "Samidare" + "Lucifer & the biscuit hammer" is not, there is only one "Samidare".
     *
     * @param all these are all the books of its authors: without the others, nothing tells these two cases apart
     */
    static Optional<FrenchSeries> match(List<BnfRecord> books, Collection<String> titles, boolean all) {
        List<String> keys = titles.stream().map(BnfSeriesFinder::key).filter(key -> key.length() > 2).toList();
        Map<String, Integer> others = new HashMap<>();
        Map<String, List<BnfRecord>> matching = new LinkedHashMap<>();
        for (BnfRecord book : books) {
            String name = key(nameOf(book));
            if (name.isEmpty()) {
                continue;
            }
            if (Stream.concat(Stream.of(nameOf(book), book.title() + " " + book.subtitle()), book.originalTitles().stream())
                    .map(BnfSeriesFinder::key).anyMatch(said -> keys.stream().anyMatch(key -> same(said, key)))) {
                matching.computeIfAbsent(name, k -> new ArrayList<>()).add(book);
            } else if (key(book.title()).equals(name)) {
                // A volume with a title of its own, "Condamnation" of "Vigilante", does not tell which series it is.
                others.merge(name, 1, Integer::sum);
            }
        }
        return matching.entrySet().stream()
                .filter(series -> haveOneSubtitle(series.getValue())
                        || series.getValue().size() >= others.getOrDefault(series.getKey(), 0))
                .max(Comparator.comparingInt(series -> series.getValue().size()))
                .map(series -> {
                    BnfRecord first = series.getValue().getFirst();
                    // The main author may not sign the sequel, nor be asked: a name we know with the subtitle is enough.
                    String whole = key(nameOf(first) + " " + first.subtitle());
                    boolean alone = all && others.getOrDefault(series.getKey(), 0) < 2 && keys.stream().noneMatch(key -> same(whole, key));
                    return new FrenchSeries(nameOf(first) + (alone || !haveOneSubtitle(series.getValue()) ? "" : ": " + first.subtitle()),
                            mainAuthor(series.getValue()));
                });
    }

    /** The one who signs the most books: "Sanctuary" is by Ikegami on all of them, with Buronson on seven only. */
    private static String mainAuthor(List<BnfRecord> books) {
        Map<String, Integer> signed = new LinkedHashMap<>();
        books.forEach(book -> book.authors().forEach(author -> signed.merge(author, 1, Integer::sum)));
        int most = signed.values().stream().max(Comparator.naturalOrder()).orElse(0);
        return signed.entrySet().stream().filter(author -> author.getValue() == most).map(Map.Entry::getKey).findFirst().orElse("");
    }

    private static boolean haveOneSubtitle(List<BnfRecord> books) {
        List<String> subtitles = books.stream().map(book -> key(book.subtitle())).distinct().toList();
        return subtitles.size() == 1 && !subtitles.getFirst().isEmpty();
    }

    private static String nameOf(BnfRecord book) {
        // Without the record of a series, "series" may be a collection of the publisher.
        return book.seriesId().isEmpty() ? book.title() : book.series();
    }

    /** "Yuukoku no Moriarty", "Yūkoku no Moriarty" and "Yukoku no Moriarty" are one name; so are "wo" and "o", "Dai-3" and "Dai3". */
    static String key(String title) {
        String plain = Normalizer.normalize(title.toLowerCase(Locale.ROOT).replace("&", " and ").replace("×", "x"), Normalizer.Form.NFKD)
                .replaceAll("\\p{M}+", "").replaceAll("[^a-z0-9]+", " ");
        return plain.replaceAll("\\bwo\\b", "o").replace(" ", "").replaceAll("o[uo]+", "o").replace("uu", "u");
    }

    /** One letter in ten may differ in a long name, a number never: "Jujutsu Kaisen 0" is another book. */
    static boolean same(String a, String b) {
        if (a.equals(b)) {
            return true;
        }
        int longest = Math.max(a.length(), b.length());
        return Math.min(a.length(), b.length()) >= 12 && a.replaceAll("\\D", "").equals(b.replaceAll("\\D", ""))
                && Math.abs(a.length() - b.length()) <= longest / 10 && distance(a, b) <= longest / 10;
    }

    /** Levenshtein: how many letters to add, remove or change. */
    private static int distance(String a, String b) {
        int[] previous = new int[b.length() + 1];
        for (int j = 0; j <= b.length(); j++) {
            previous[j] = j;
        }
        for (int i = 1; i <= a.length(); i++) {
            int[] current = new int[b.length() + 1];
            current[0] = i;
            for (int j = 1; j <= b.length(); j++) {
                current[j] = Math.min(Math.min(current[j - 1], previous[j]) + 1,
                        previous[j - 1] + (a.charAt(i - 1) == b.charAt(j - 1) ? 0 : 1));
            }
            previous = current;
        }
        return previous[b.length()];
    }
}
