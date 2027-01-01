package com.iozycore.core.metadata.general;

import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.util.Optional;

/** The legal deposit of France: every book, and most games, films and discs sold here (open licence, no key). */
@Component
@Order(1)
public class BnfCodeTitles implements CodeTitleSource {

    public static final String CODE = "BNF";
    public static final String LABEL = "BnF";

    @Override
    public String sourceCode() {
        return CODE;
    }

    @Override
    public Optional<CodeTitle> titleOf(String code) {
        return title(BnfRecords.search(byCode(code), 1, 1));
    }

    /** A record writes the code of an American maker with its first zero or without it. */
    public static String byCode(String code) {
        return code.startsWith("978") || code.startsWith("979") ? "bib.isbn adj \"" + code + "\""
                : code.startsWith("0") ? "bib.ean any \"" + code + "\" or bib.ean any \"" + code.substring(1) + "\""
                : "bib.ean any \"" + code + "\"";
    }

    static Optional<CodeTitle> title(BnfRecords.Page page) {
        return page.records().stream().findFirst()
                .map(record -> new CodeTitle((record.title() + " " + record.part()).trim(), "", true));
    }
}
