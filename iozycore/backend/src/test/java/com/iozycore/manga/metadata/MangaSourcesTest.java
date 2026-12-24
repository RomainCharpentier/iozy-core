package com.iozycore.manga.metadata;

import com.iozycore.core.metadata.CategorySources.Problem;
import com.iozycore.manga.metadata.googlebooks.GoogleBooksHttpClient;
import org.junit.jupiter.api.Test;

import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

class MangaSourcesTest {

    @Test
    void the_missing_keys_are_named() {
        assertThat(new MangaSources("", new GoogleBooksHttpClient("", "")).problems()).isEqualTo(Map.of(
                MangaSources.MYANIMELIST, Problem.KEY_MISSING, MangaSources.GOOGLE_BOOKS, Problem.KEY_MISSING));
        assertThat(new MangaSources("id", new GoogleBooksHttpClient("key", "")).problems()).isEmpty();
    }

    @Test
    void a_spent_quota_goes_before_a_missing_key() {
        GoogleBooksHttpClient spent = new GoogleBooksHttpClient("", "") {
            @Override
            public boolean isQuotaLikelyExhausted() {
                return true;
            }
        };

        assertThat(new MangaSources("id", spent).problems()).isEqualTo(Map.of(MangaSources.GOOGLE_BOOKS, Problem.QUOTA_REACHED));
    }
}
