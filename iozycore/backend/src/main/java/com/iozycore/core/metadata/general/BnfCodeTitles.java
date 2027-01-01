package com.iozycore.core.metadata.general;

import com.iozycore.core.metadata.SourceUnavailableException;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.w3c.dom.Document;
import org.w3c.dom.Element;
import org.w3c.dom.NodeList;
import org.xml.sax.InputSource;

import javax.xml.parsers.DocumentBuilderFactory;
import java.io.StringReader;
import java.util.Optional;

/** The legal deposit of France: every book, and most games, films and discs sold here (open licence, no key). */
@Component
@Order(1)
public class BnfCodeTitles implements CodeTitleSource {

    public static final String CODE = "BNF";
    public static final String LABEL = "BnF";

    private static final String URL = "https://catalogue.bnf.fr/api/SRU?version=1.2&operation=searchRetrieve"
            + "&maximumRecords=1&query=%s";

    @Override
    public String sourceCode() {
        return CODE;
    }

    @Override
    public Optional<CodeTitle> titleOf(String code) {
        // A record writes the code of an American maker with its first zero or without it.
        String query = code.startsWith("978") || code.startsWith("979") ? "bib.isbn adj \"" + code + "\""
                : code.startsWith("0") ? "bib.ean any \"" + code + "\" or bib.ean any \"" + code.substring(1) + "\""
                : "bib.ean any \"" + code + "\"";
        return parse(SourceHttp.get(URL, query));
    }

    /** 200$a is the title, 200$h and 200$i the number and the name of a part. */
    static Optional<CodeTitle> parse(String xml) {
        try {
            DocumentBuilderFactory factory = DocumentBuilderFactory.newInstance();
            factory.setFeature("http://apache.org/xml/features/disallow-doctype-decl", true);
            factory.setNamespaceAware(true);
            Document document = factory.newDocumentBuilder().parse(new InputSource(new StringReader(xml)));
            NodeList fields = document.getElementsByTagNameNS("*", "datafield");
            for (int i = 0; i < fields.getLength(); i++) {
                Element field = (Element) fields.item(i);
                if ("200".equals(field.getAttribute("tag"))) {
                    String title = (subfield(field, "a") + " " + subfield(field, "h") + " " + subfield(field, "i"))
                            .replaceAll("[\\x{0088}\\x{0089}\\x{0098}\\x{009C}]", "").replaceAll("\\s+", " ").trim();
                    return title.isEmpty() ? Optional.empty() : Optional.of(new CodeTitle(title, "", true));
                }
            }
            return Optional.empty();
        } catch (Exception e) {
            throw new SourceUnavailableException("Unreadable BnF answer: " + e.getMessage(), e);
        }
    }

    private static String subfield(Element field, String code) {
        NodeList subfields = field.getElementsByTagNameNS("*", "subfield");
        for (int i = 0; i < subfields.getLength(); i++) {
            if (code.equals(((Element) subfields.item(i)).getAttribute("code"))) {
                return subfields.item(i).getTextContent().trim();
            }
        }
        return "";
    }
}
