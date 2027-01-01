package com.iozycore.core.metadata.general;

import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.util.Optional;

/** Shop articles of the whole world, by barcode. Without a key: 100 questions a day, so it is asked last. */
@Component
@Order(2)
public class UpcItemDbCodeTitles implements CodeTitleSource {

    public static final String CODE = "UPCITEMDB";
    public static final String LABEL = "UPCitemdb";

    private static final String URL = "https://api.upcitemdb.com/prod/trial/lookup?upc=%s";

    @Override
    public String sourceCode() {
        return CODE;
    }

    @Override
    public Optional<CodeTitle> titleOf(String code) {
        return parse(SourceHttp.get(URL, code));
    }

    static Optional<CodeTitle> parse(String json) {
        JsonNode item = new ObjectMapper().readTree(json).path("items").path(0);
        String title = item.path("title").asString("").trim();
        return title.isEmpty() ? Optional.empty()
                : Optional.of(new CodeTitle(title, item.path("brand").asString("").trim(), false));
    }
}
