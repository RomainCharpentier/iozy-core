package com.iozycore.boardgame.bgg;

import com.iozycore.core.metadata.SourceUnavailableException;
import com.iozycore.core.metadata.TtlCache;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.w3c.dom.Document;
import org.w3c.dom.Element;
import org.w3c.dom.Node;
import org.w3c.dom.NodeList;

import javax.xml.parsers.DocumentBuilderFactory;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.atomic.AtomicBoolean;

/**
 * Fetches one specific BGG game through the /thing endpoint: its cover,
 * players, playing time, designers, categories and mechanics. The search
 * endpoint gives none of these (see BggMetadataProvider).
 *
 * <p>Called for one game when it is added or its preview is opened (batch 160),
 * and by Discover; for the covers of a search, once for all its results.
 *
 * <p>Answers are kept for a day. Opening the preview, then adding the game,
 * then reloading it costs one call, not three. Only answers are kept: a
 * silent BGG is asked again next time.
 */
@Component
@Slf4j
public class BggThingFetcher {

    private static final String THING_URL = "https://boardgamegeek.com/xmlapi2/thing?id=%s";

    @Value("${bgg.application-token:}")
    private String applicationToken;

    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(5))
            .build();

    private final TtlCache<String, BggThing> cache = new TtlCache<>(Duration.ofHours(24), 500);
    private final AtomicBoolean missingTokenLogged = new AtomicBoolean();

    /**
     * Everything /thing says about this game.
     *
     * @throws SourceUnavailableException when BGG did not answer
     */
    public BggThing fetchThing(String bggId) {
        return fetchThings(List.of(bggId)).getOrDefault(bggId, emptyThing());
    }

    /** Several games in one call, by id. BGG takes twenty at once. */
    Map<String, BggThing> fetchThings(List<String> bggIds) {
        Map<String, BggThing> things = new HashMap<>();
        bggIds.forEach(id -> cache.get(id).ifPresent(thing -> things.put(id, thing)));
        List<String> missing = bggIds.stream().filter(id -> !things.containsKey(id)).distinct().limit(20).toList();
        if (!missing.isEmpty()) {
            things.putAll(ask(missing));
        }
        return things;
    }

    private Map<String, BggThing> ask(List<String> bggIds) {
        String asked = String.join(",", bggIds);
        if ((applicationToken == null || applicationToken.isBlank()) && missingTokenLogged.compareAndSet(false, true)) {
            log.warn("No bgg.application-token configured - unauthenticated BGG /thing calls, "
                    + "not compliant with BGG's current terms (see boardgamegeek.com/using_the_xml_api)");
        }
        try {
            HttpRequest request = BggAuthorization.applyToken(HttpRequest.newBuilder()
                            .uri(URI.create(THING_URL.formatted(asked)))
                            .timeout(Duration.ofSeconds(8))
                            .GET(),
                    applicationToken).build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() != 200) {
                throw new SourceUnavailableException("BGG answered " + response.statusCode() + " for /thing?id=" + asked);
            }

            Map<String, BggThing> things = parseThings(response.body());
            bggIds.forEach(id -> cache.put(id, things.computeIfAbsent(id, unknown -> emptyThing())));
            return things;
        } catch (SourceUnavailableException e) {
            throw e;
        } catch (Exception e) {
            throw new SourceUnavailableException("BGG /thing call failed for id " + asked + ": " + e.getMessage(), e);
        }
    }

    Set<String> parse(String xmlBody) {
        return parseThing(xmlBody).categoriesAndMechanics();
    }

    BggThing parseThing(String xmlBody) {
        return parseThings(xmlBody).values().stream().findFirst().orElse(emptyThing());
    }

    /** An unreadable answer gives no game, not an error: BGG did answer. */
    Map<String, BggThing> parseThings(String xmlBody) {
        Map<String, BggThing> things = new LinkedHashMap<>();
        try {
            DocumentBuilderFactory factory = DocumentBuilderFactory.newInstance();
            factory.setFeature("http://apache.org/xml/features/disallow-doctype-decl", true);
            Document document = factory.newDocumentBuilder()
                    .parse(new org.xml.sax.InputSource(new java.io.StringReader(xmlBody)));

            NodeList items = document.getElementsByTagName("item");
            for (int i = 0; i < items.getLength(); i++) {
                Element item = (Element) items.item(i);
                things.put(item.getAttribute("id"), thing(item));
            }
        } catch (Exception e) {
            log.warn("Unreadable BGG /thing response: {}", e.getMessage());
        }
        return things;
    }

    private static BggThing thing(Element item) {
        List<String> designers = new ArrayList<>();
        Set<String> categoriesAndMechanics = new LinkedHashSet<>();
        List<String> publishers = new ArrayList<>();
        NodeList links = item.getElementsByTagName("link");
        for (int i = 0; i < links.getLength(); i++) {
            Element link = (Element) links.item(i);
            String type = link.getAttribute("type");
            String value = link.getAttribute("value").trim();
            if (value.isEmpty()) {
                continue;
            }
            if ("boardgamecategory".equals(type) || "boardgamemechanic".equals(type)) {
                categoriesAndMechanics.add(value);
            } else if ("boardgamedesigner".equals(type) && !"(Uncredited)".equals(value)) {
                designers.add(value);
            } else if ("boardgamepublisher".equals(type) && !value.startsWith("(")) {
                // "(Self-Published)", "(Web published)", "(Public Domain)": not a publisher one can shelve under.
                publishers.add(value);
            }
        }

        return new BggThing(
                childText(item, "image"),
                childValue(item, "yearpublished"),
                positiveNumber(childValue(item, "minplayers")),
                positiveNumber(childValue(item, "maxplayers")),
                positiveNumber(childValue(item, "playingtime")),
                List.copyOf(designers),
                categoriesAndMechanics,
                List.copyOf(publishers));
    }

    private static BggThing emptyThing() {
        return new BggThing(null, null, null, null, null, List.of(), Set.of(), List.of());
    }

    /** The text of a direct child, like {@code <image>url</image>}. */
    private static String childText(Element parent, String tagName) {
        Element child = directChild(parent, tagName);
        if (child == null) {
            return null;
        }
        String text = child.getTextContent().trim();
        return text.isEmpty() ? null : text;
    }

    /** The {@code value} attribute of a direct child, like {@code <minplayers value="2"/>}. */
    private static String childValue(Element parent, String tagName) {
        Element child = directChild(parent, tagName);
        if (child == null) {
            return null;
        }
        String value = child.getAttribute("value").trim();
        return value.isEmpty() ? null : value;
    }

    private static Element directChild(Element parent, String tagName) {
        for (Node node = parent.getFirstChild(); node != null; node = node.getNextSibling()) {
            if (node instanceof Element element && tagName.equals(element.getTagName())) {
                return element;
            }
        }
        return null;
    }

    /** BGG writes "0" when nobody filled the field in: that is no answer. */
    private static Integer positiveNumber(String value) {
        if (value == null) {
            return null;
        }
        try {
            int number = Integer.parseInt(value);
            return number > 0 ? number : null;
        } catch (NumberFormatException e) {
            return null;
        }
    }
}
