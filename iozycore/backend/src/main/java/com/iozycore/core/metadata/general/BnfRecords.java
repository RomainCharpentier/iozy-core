package com.iozycore.core.metadata.general;

import com.iozycore.core.domain.shared.Barcodes;
import com.iozycore.core.metadata.SourceUnavailableException;
import org.w3c.dom.Document;
import org.w3c.dom.Element;
import org.w3c.dom.NodeList;
import org.xml.sax.InputSource;

import javax.xml.parsers.DocumentBuilderFactory;
import java.io.StringReader;
import java.time.Duration;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Stream;

/** The catalogue of the BnF: every book, comic, film and record sold in France. No key; it refuses a fast caller. */
public final class BnfRecords {

    private static final String URL = "https://catalogue.bnf.fr/api/SRU?version=1.2&operation=searchRetrieve"
            + "&maximumRecords=%d&startRecord=%d&query=%%s";
    private static final Pattern YEAR = Pattern.compile("(?:1[89]|20)\\d{2}");
    private static final Pattern RANGE = Pattern.compile("\\d\\s*(?:-|à|&|et)\\s*\\d");
    private static final Pattern NUMBER = Pattern.compile("\\d{1,4}");

    private BnfRecords() {
    }

    /**
     * One record, null or empty for what it does not say.
     *
     * @param id          "cb42284376s", the end of its permanent address
     * @param number      its number in the series, or the number of the part
     * @param seriesId    the record of its series, as its eight digits
     * @param statement   what its edition says of itself: "Éd. de luxe"
     * @param set         a whole series or collection, not one object
     * @param subtitle    "roman", "l'intégrale"
     * @param content     how it speaks: "txt" words, "sti" drawings, "tdi" a film
     * @param original    the language it was written in, when it is translated
     * @param subjects    its classes: "805" and "741.5" are comics
     * @param cover       the BnF has its cover (see {@link #coverUrl})
     * @param originalTitles the titles it was translated from
     */
    public record BnfRecord(String id, String title, String part, List<String> authors, String publisher, String year,
                            String code, String language, String series, Integer number, String seriesId,
                            String statement, boolean set, String subtitle, List<String> content, String original,
                            List<String> subjects, boolean cover, List<String> originalTitles) {

        public String coverUrl() {
            return cover ? "https://catalogue.bnf.fr/couverture?&appName=NE&idArk=ark:/12148/" + id + "&couverture=1" : null;
        }
    }

    private static final long REFUSED_MS = 4000;
    private static final int MOST_TRIES = 5;

    public record Page(int total, List<BnfRecord> records) {
    }

    /** @throws SourceUnavailableException when the BnF does not answer */
    public static Page search(String query, int start, int size) {
        return parse(answerOf(Duration.ofSeconds(6), query, start, size));
    }

    /** A hundred records of a common title take the BnF up to seven seconds, the first time they are asked. */
    public static Page searchPatiently(String query, int start, int size) {
        return parse(answerOf(Duration.ofSeconds(20), query, start, size));
    }

    /** The same answer as the BnF wrote it, for a reader with its own rules. */
    public static String answer(String query, int start, int size) {
        return answer(query, start, size, Duration.ofSeconds(20));
    }

    /** For a caller nobody waits for: on a slow day a hundred records take the BnF thirteen seconds. */
    public static String answer(String query, int start, int size, Duration patience) {
        return answerOf(patience, query, start, size);
    }

    /**
     * The BnF refuses one call in ten, a few seconds long, even to a caller that asks one thing at a time (measured
     * on 2027-01-01, 90 calls): asking more slowly changes nothing, asking again does. Under load it lasts over 8 s.
     */
    private static String answerOf(Duration patience, String query, int start, int size) {
        String url = URL.formatted(size, start);
        for (int tries = 1; ; tries++) {
            try {
                return SourceHttp.get(patience, url, query);
            } catch (SourceHttp.InAHurry e) {
                if (tries == MOST_TRIES) {
                    throw e;
                }
                try {
                    Thread.sleep(REFUSED_MS);
                } catch (InterruptedException interrupted) {
                    Thread.currentThread().interrupt();
                    throw e;
                }
            }
        }
    }

    /** The words of a title inside a query: a quote would end it. */
    public static String words(String title) {
        return title.replaceAll("[\"\\\\]", " ").trim();
    }

    public static Page parse(String xml) {
        try {
            DocumentBuilderFactory factory = DocumentBuilderFactory.newInstance();
            factory.setFeature("http://apache.org/xml/features/disallow-doctype-decl", true);
            factory.setNamespaceAware(true);
            Document document = factory.newDocumentBuilder().parse(new InputSource(new StringReader(xml)));
            List<BnfRecord> records = new ArrayList<>();
            NodeList found = document.getElementsByTagNameNS("*", "record");
            for (int i = 0; i < found.getLength(); i++) {
                Element element = (Element) found.item(i);
                if (!element.getAttribute("id").isEmpty()) {
                    records.add(read(element));
                }
            }
            NodeList total = document.getElementsByTagNameNS("*", "numberOfRecords");
            return new Page(total.getLength() == 0 ? records.size() : Integer.parseInt(total.item(0).getTextContent().trim()),
                    records.stream().filter(record -> !record.title().isEmpty()).toList());
        } catch (Exception e) {
            throw new SourceUnavailableException("Unreadable BnF answer: " + e.getMessage(), e);
        }
    }

    private static BnfRecord read(Element record) {
        String code = first(record, "073", "a");
        String isbn = first(record, "010", "a");
        List<String> dates = Stream.of("214", "210").map(tag -> all(record, tag, "d")).filter(found -> !found.isEmpty()).findFirst().orElse(List.of(""));
        // "Dupuis, 1966 -, 1985": since when the publisher has this address, then the year of the book.
        String published = dates.getFirst().endsWith("-") && !dates.getLast().endsWith("-") ? dates.getLast() : dates.getFirst();
        Matcher year = YEAR.matcher(published);
        Set<String> authors = new LinkedHashSet<>();
        for (String tag : List.of("700", "701", "702")) {
            for (Element field : fields(record, tag)) {
                String name = (subfield(field, "b") + " " + subfield(field, "a")).trim();
                if (!name.isEmpty()) {
                    authors.add(name);
                }
            }
        }
        String series = first(record, "461", "t").isEmpty() ? first(record, "225", "a") : first(record, "461", "t");
        String numbers = Stream.of(first(record, "461", "v"), first(record, "225", "v"), first(record, "200", "h"))
                .filter(text -> !text.isEmpty()).findFirst().orElse("");
        // "1-4" is a box of four volumes, not the first one.
        Matcher number = NUMBER.matcher(RANGE.matcher(numbers).find() ? "" : numbers);
        String publisher = first(record, "214", "c").isEmpty() ? first(record, "210", "c") : first(record, "214", "c");
        return new BnfRecord(record.getAttribute("id").replaceFirst("^.*/", ""), first(record, "200", "a"),
                (first(record, "200", "h") + " " + first(record, "200", "i")).trim(), List.copyOf(authors),
                publisher.replaceAll("\\[(?:éd|distrib)[^\\]]*]|^\\[|]$", "").trim(), year.find() ? year.group() : "",
                Barcodes.normalize(code).or(() -> Barcodes.normalize(isbn)).orElse(""),
                // "und": nobody noted the language, on many albums of the 1980s.
                first(record, "101", "a").replace("und", ""),
                series.replaceAll("[\\s.,:;]+$", ""), number.find() ? Integer.valueOf(number.group()) : null,
                first(record, "461", "0"), first(record, "205", "a"),
                published.trim().endsWith("-") || published.trim().endsWith("-...."), first(record, "200", "e"),
                all(record, "181", "c"), first(record, "101", "c"),
                Stream.concat(all(record, "686", "a").stream(), all(record, "676", "a").stream()).toList(),
                all(record, "856", "b").contains("Première de couverture"), all(record, "454", "t"));
    }

    private static List<Element> fields(Element record, String tag) {
        List<Element> kept = new ArrayList<>();
        NodeList fields = record.getElementsByTagNameNS("*", "datafield");
        for (int i = 0; i < fields.getLength(); i++) {
            if (tag.equals(((Element) fields.item(i)).getAttribute("tag"))) {
                kept.add((Element) fields.item(i));
            }
        }
        return kept;
    }

    private static List<String> all(Element record, String tag, String code) {
        return fields(record, tag).stream().flatMap(field -> subfields(field, code).stream()).filter(text -> !text.isEmpty()).toList();
    }

    private static String first(Element record, String tag, String code) {
        return fields(record, tag).stream().map(field -> subfield(field, code)).filter(text -> !text.isEmpty())
                .findFirst().orElse("");
    }

    private static String subfield(Element field, String code) {
        return subfields(field, code).stream().findFirst().orElse("");
    }

    /** Without the two marks that hide an article from the sorting. */
    private static List<String> subfields(Element field, String code) {
        List<String> kept = new ArrayList<>();
        NodeList subfields = field.getElementsByTagNameNS("*", "subfield");
        for (int i = 0; i < subfields.getLength(); i++) {
            if (code.equals(((Element) subfields.item(i)).getAttribute("code"))) {
                kept.add(subfields.item(i).getTextContent().replaceAll("[\\x{0088}\\x{0089}\\x{0098}\\x{009C}]", "")
                        .replaceAll("\\s+", " ").trim());
            }
        }
        return kept;
    }
}
