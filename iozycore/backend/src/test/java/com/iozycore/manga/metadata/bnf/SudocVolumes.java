package com.iozycore.manga.metadata.bnf;

import com.iozycore.core.metadata.SourceUnavailableException;
import com.iozycore.manga.metadata.VolumeCandidate;

import java.io.IOException;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.text.Normalizer;
import java.time.Duration;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

/**
 * The volumes of a series in the Sudoc, the catalogue of the French university libraries: the second source of
 * {@code KnownVolumesBuilder}, for the books whose record the BnF lacks. Same UNIMARC records, so same reading rules.
 * Its data is under the open licence, source "Agence bibliographique de l'enseignement supérieur", except the records
 * that come from elsewhere: field 801 names the maker, and only the ones of the Abes and of the BnF are read.
 */
public final class SudocVolumes {

    private static final String SEARCH_URL = "https://www.sudoc.abes.fr/cbs/sru/?operation=searchRetrieve&version=1.1"
            + "&recordSchema=unimarc&maximumRecords=100&startRecord=%d&query=%s";
    private static final int RECORDS_MAX = 400;
    private static final Pattern TOTAL = Pattern.compile("<srw:numberOfRecords>(\\d+)<");
    private static final Pattern RECORD = Pattern.compile("(?s)<record>.*?</record>");
    private static final Pattern MADE_BY = Pattern.compile("(?s)<datafield tag=\"801\".*?<subfield code=\"b\">([^<]*)<");
    private static final List<String> OPEN_MAKERS = List.of("abes", "bnf", "bn", "fr-751131015");

    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();
    private final BnfVolumeSearchProvider reader = new BnfVolumeSearchProvider(null);

    public List<VolumeCandidate> search(String title, String author, List<String> otherWorks) {
        List<String> pages = new ArrayList<>();
        try {
            int total = Integer.MAX_VALUE;
            for (int start = 1; start <= Math.min(total, RECORDS_MAX); start += 100) {
                HttpResponse<String> answer = http.send(HttpRequest.newBuilder(URI.create(SEARCH_URL.formatted(start,
                                URLEncoder.encode(query(title, author), StandardCharsets.UTF_8))))
                        .timeout(Duration.ofSeconds(60)).build(), HttpResponse.BodyHandlers.ofString());
                if (answer.statusCode() != 200) {
                    throw new SourceUnavailableException("The Sudoc answered " + answer.statusCode());
                }
                Matcher count = TOTAL.matcher(answer.body());
                total = count.find() ? Integer.parseInt(count.group(1)) : 0;
                pages.add(asBnf(answer.body()));
            }
            return reader.parse(pages, title, otherWorks);
        } catch (IOException e) {
            throw new SourceUnavailableException("The Sudoc did not answer: " + e.getMessage());
        } catch (SourceUnavailableException e) {
            throw e;
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }

    /** Each word of the title; the family name too when the title is short: "Monster" alone is thousands of books. */
    static String query(String title, String author) {
        List<String> words = Arrays.stream(plain(title).split("[^a-z0-9]+")).filter(word -> word.length() > 1).toList();
        if (words.isEmpty()) {
            words = List.of(plain(title).trim());
        }
        String query = words.stream().map(word -> "mti=" + word).collect(Collectors.joining(" and ")) + " and lan=fre";
        String[] names = plain(author).trim().split("[^a-z0-9]+");
        return words.size() > 2 || author.isBlank() ? query : query + " and aut=" + names[names.length - 1];
    }

    private static String plain(String text) {
        return Normalizer.normalize(text, Normalizer.Form.NFD).replaceAll("\\p{M}", "").toLowerCase();
    }

    /** The open records only, written the way the BnF writes them. */
    static String asBnf(String page) {
        StringBuilder records = new StringBuilder("<r xmlns:mxc=\"info:lc/xmlns/marcxchange-v2\">");
        for (Matcher record = RECORD.matcher(page); record.find(); ) {
            Matcher maker = MADE_BY.matcher(record.group());
            if (maker.find() && OPEN_MAKERS.contains(maker.group(1).trim().toLowerCase())) {
                // \u0098 and \u009c frame the article that the sort skips: "The" ancient magus bride.
                records.append(record.group().replaceAll("[\u0098\u009c]", "").replaceAll("<(/?)(record|(?:data|control|sub)field)", "<$1mxc:$2"));
            }
        }
        return records.append("</r>").toString();
    }
}
