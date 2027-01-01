package com.iozycore.core.metadata.general;

import com.iozycore.core.domain.catalog.EntityType;
import com.iozycore.core.domain.shared.Barcodes;
import com.iozycore.core.domain.shared.TexteRecherche;
import com.iozycore.core.metadata.BarcodeLookup;
import com.iozycore.core.metadata.BarcodeMetadataProvider;
import com.iozycore.core.metadata.CategorySources;
import com.iozycore.core.metadata.MetadataCandidate;
import com.iozycore.core.metadata.MetadataProvider;
import com.iozycore.core.metadata.SourceUnavailableException;
import com.iozycore.core.metadata.TtlCache;
import com.iozycore.core.metadata.general.CodeTitleSource.CodeTitle;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.util.Arrays;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

/**
 * Recognizes a barcode in a category whose own sources know none: a general source names the article, then
 * the sources of the category find the work of that name. The code stays on the work, so that the
 * catalogue knows it the next time, without any source.
 */
@Component
@Order(Ordered.LOWEST_PRECEDENCE)
@RequiredArgsConstructor
@Slf4j
public class CodeTitleProvider implements BarcodeMetadataProvider {

    /** What a shop writes around a title. */
    private static final String SHOP_WORDS = "(?i)\\b(?:nintendo (?:switch(?: 2)?|3?ds|wii u?|gamecube)|switch|wii u?|"
            + "play ?station ?[1-5]?|ps[1-5]|xbox(?: (?:one|360|series [xs]))?|video ?games?|board games?|card games?|games?|"
            + "jeux? (?:vid[ée]o|de soci[ée]t[ée]|de cartes)|(?:eu|us|uk|french|import) version|region free|blu-?ray|dvd|spiel)\\b";

    private final List<CodeTitleSource> codeSources;
    private final List<MetadataProvider> providers;
    private final List<CategorySources> universes;
    /** One scan asks several categories: the shop is asked once. */
    private final TtlCache<String, Optional<CodeTitle>> titles = new TtlCache<>(Duration.ofHours(1), 500);

    @Override
    public boolean supports(EntityType entityType) {
        return codeSources.stream().anyMatch(source -> CategorySources.feeds(universes, source.sourceCode(), entityType));
    }

    /** Needs the category: see {@link #lookupDetailed(EntityType, String)}. */
    @Override
    public Optional<MetadataCandidate> lookup(String barcode) {
        return Optional.empty();
    }

    @Override
    public BarcodeLookup lookupDetailed(EntityType type, String barcode) {
        String code = Barcodes.normalize(barcode).orElse(null);
        boolean book = code != null && (code.startsWith("978") || code.startsWith("979"));
        // A book is never a game: its ISBN would only find the novel of the same name.
        if (code == null || book && type.enabledSources().isEmpty()) {
            return BarcodeLookup.absent();
        }
        boolean everyoneAnswered = true;
        for (CodeTitleSource source : codeSources) {
            // BnfWorks already asked the BnF for a category of one's own.
            boolean asked = source instanceof BnfCodeTitles && !type.enabledSources().isEmpty();
            if (asked || !CategorySources.feeds(universes, source.sourceCode(), type)) {
                continue;
            }
            try {
                Optional<MetadataCandidate> found = titleOf(source, code).filter(title -> !ofAnotherUniverse(type, title)).flatMap(title -> work(type, title, source));
                if (found.isPresent()) {
                    return BarcodeLookup.found(withCode(found.get(), code));
                }
            } catch (SourceUnavailableException e) {
                log.warn("Barcode not read: {}", e.getMessage());
                everyoneAnswered = false;
            }
        }
        return everyoneAnswered ? BarcodeLookup.absent() : BarcodeLookup.unavailable();
    }

    private Optional<CodeTitle> titleOf(CodeTitleSource source, String code) {
        String key = source.sourceCode() + " " + code;
        return titles.get(key).orElseGet(() -> {
            Optional<CodeTitle> title = source.titleOf(code);
            titles.put(key, title);
            return title;
        });
    }

    /** "Catan Board Game" is not the video game of the same name. */
    private boolean ofAnotherUniverse(EntityType type, CodeTitle title) {
        return universes.stream().noneMatch(universe -> speaksOf(universe, title) && covers(universe, type))
                && universes.stream().anyMatch(universe -> speaksOf(universe, title) && !covers(universe, type));
    }

    private static boolean covers(CategorySources universe, EntityType type) {
        return !type.enabledSources().isEmpty() || universe.sources().stream().anyMatch(source -> source.typeCode().equals(type.code()));
    }

    private static boolean speaksOf(CategorySources universe, CodeTitle title) {
        return !universe.shopWords().isEmpty()
                && java.util.regex.Pattern.compile("(?i)\\b(?:" + universe.shopWords() + ")\\b").matcher(title.title()).find();
    }

    private Optional<MetadataCandidate> work(EntityType type, CodeTitle title, CodeTitleSource source) {
        String name = title.exact() ? title.title() : withoutShopWords(title);
        Optional<MetadataCandidate> known = providers.stream().filter(provider -> provider.supports(type))
                .map(provider -> bestMatch(name, provider.search(name))).flatMap(Optional::stream).findFirst();
        // The title alone is enough to add a work by hand, when it is a title and not the words of a shop.
        return known.or(() -> title.exact()
                ? Optional.of(new MetadataCandidate(source.sourceCode(), "", name, null, Map.of())) : Optional.empty());
    }

    static String withoutShopWords(CodeTitle title) {
        String name = title.title().replaceAll("\\(.*?\\)|\\[.*?]", " ").replaceAll(SHOP_WORDS, " ");
        if (!title.brand().isEmpty() && !name.trim().equalsIgnoreCase(title.brand())) {
            name = name.replaceAll("(?i)\\b" + java.util.regex.Pattern.quote(title.brand()) + "\\b", " ");
        }
        return name.replaceAll("\\s+[-:|,]\\s+(?=[-:|,]|$)|^[\\s\\-:|,]+|[\\s\\-:|,]+$", " ").replaceAll("\\s+", " ").trim();
    }

    /** The work whose every word is in the name; the longest title when several are. */
    static Optional<MetadataCandidate> bestMatch(String name, List<MetadataCandidate> works) {
        Set<String> words = words(name);
        return works.stream().filter(work -> !words(work.title()).isEmpty() && words.containsAll(words(work.title())))
                .max(Comparator.comparingInt((MetadataCandidate work) -> words(work.title()).size()));
    }

    private static Set<String> words(String text) {
        Set<String> words = new HashSet<>(Arrays.asList(TexteRecherche.pourRecherche(text).split(" ")));
        words.remove("");
        return words;
    }

    private static MetadataCandidate withCode(MetadataCandidate work, String code) {
        Map<String, Object> attributes = new HashMap<>(work.attributes());
        attributes.put(Barcodes.ATTRIBUTE, code);
        return new MetadataCandidate(work.source(), work.externalId(), work.title(), work.imageUrl(), attributes, work.volume());
    }
}
