package com.iozycore.manga.metadata.openlibrary;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class OpenLibraryCoversTest {

    @Test
    void keeps_only_the_isbns_that_have_a_cover() {
        assertThat(new OpenLibraryCovers().parse("""
                {"ISBN:287129366X": {"cover": {"large": "https://covers.openlibrary.org/b/id/991984-L.jpg"}},
                 "ISBN:9780000000002": {"title": "no image"}}""")).containsExactly(
                org.assertj.core.api.Assertions.entry("287129366X", "https://covers.openlibrary.org/b/id/991984-L.jpg"));
    }
}
