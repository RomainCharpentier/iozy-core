package com.iozycore.core.metadata.general;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class OpenLibraryImagesTest {

    @Test
    void keeps_only_the_isbns_that_have_a_cover() {
        assertThat(OpenLibraryImages.parse("""
                {"ISBN:287129366X": {"cover": {"large": "https://covers.openlibrary.org/b/id/991984-L.jpg"}},
                 "ISBN:9780000000002": {"title": "no image"}}""")).containsExactly(
                org.assertj.core.api.Assertions.entry("287129366X", "https://covers.openlibrary.org/b/id/991984-L.jpg"));
    }
}
