package com.iozycore.manga.metadata.anilist;

import com.iozycore.core.metadata.MetadataCandidate;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class AniListMetadataProviderTest {

    @Test
    void never_suggests_an_adult_work() throws Exception {
        String body = """
                { "data": { "Page": { "media": [
                  { "id": 1, "isAdult": true, "title": { "romaji": "Explicit" } },
                  { "id": 2, "isAdult": false, "title": { "romaji": "Pluto" } }
                ] } } }
                """;

        List<MetadataCandidate> candidates = new AniListMetadataProvider().parse(body);

        assertThat(candidates).extracting(MetadataCandidate::title).containsExactly("Pluto");
    }
}
