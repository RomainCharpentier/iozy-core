package com.iozycore.core.domain.catalog;

import java.util.HashMap;
import java.util.Map;

/**
 * The ids a work has at its sources, among its attributes: every key that ends with "Id" ("malId",
 * "igdbId", "bggId"), a rule each provider follows. An id names a work better than a title does.
 */
public final class SourceIds {

    private SourceIds() {
    }

    public static Map<String, String> of(Map<String, Object> attributes) {
        Map<String, String> ids = new HashMap<>();
        attributes.forEach((key, value) -> {
            if (key.endsWith("Id") && (value instanceof String || value instanceof Number)
                    && !value.toString().isBlank()) {
                ids.put(key, value.toString().trim());
            }
        });
        return ids;
    }

    /** One source gives them the same id: the same work, whatever the titles. */
    public static boolean same(Map<String, Object> a, Map<String, Object> b) {
        Map<String, String> other = of(b);
        return of(a).entrySet().stream().anyMatch(id -> id.getValue().equals(other.get(id.getKey())));
    }

    /** One source gives them two ids: two works, even under one title ("Resident Evil 4", 2005 and 2023). */
    public static boolean different(Map<String, Object> a, Map<String, Object> b) {
        Map<String, String> other = of(b);
        return !same(a, b) && of(a).keySet().stream().anyMatch(other::containsKey);
    }
}
