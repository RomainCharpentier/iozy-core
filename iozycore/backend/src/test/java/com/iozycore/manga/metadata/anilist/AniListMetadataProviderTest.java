package com.iozycore.manga.metadata.anilist;

import com.iozycore.core.metadata.MetadataCandidate;
import com.iozycore.manga.metadata.SeriesNames;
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

    @Test
    void what_the_readers_recommend_leaves_out_novels_animes_and_adult_works() throws Exception {
        String body = """
                { "data": { "Page": { "media": [ { "idMal": 2, "recommendations": { "nodes": [
                  { "rating": 300, "mediaRecommendation": { "id": 1, "type": "MANGA", "format": "MANGA", "title": { "romaji": "Vagabond" } } },
                  { "rating": 200, "mediaRecommendation": { "id": 2, "type": "MANGA", "format": "NOVEL", "title": { "romaji": "Novel" } } },
                  { "rating": 200, "mediaRecommendation": { "id": 3, "type": "ANIME", "format": "TV", "title": { "romaji": "Anime" } } },
                  { "rating": 200, "mediaRecommendation": { "id": 4, "type": "MANGA", "isAdult": true, "title": { "romaji": "Explicit" } } },
                  { "rating": 200, "mediaRecommendation": null }
                ] } } ] } } }
                """;

        assertThat(new AniListMetadataProvider().parseReaderPicks(body)).singleElement().satisfies(pick -> {
            assertThat(pick.work().title()).isEqualTo("Vagabond");
            assertThat(pick.fromMalId()).isEqualTo("2");
            assertThat(pick.votes()).isEqualTo(300);
        });
    }

    @Test
    void the_names_of_a_series_are_the_latin_ones_and_its_authors_not_its_helpers() throws Exception {
        String body = """
                { "data": { "Page": { "media": [ {
                  "title": { "romaji": "Gokushufudou", "english": null }, "synonyms": ["La voie du tablier", "極主夫道", "Путь"],
                  "staff": { "edges": [
                    { "role": "Story & Art", "node": { "name": { "full": "Kousuke Oono", "alternative": ["Kosuke Ono (大野)", "ono"] } } },
                    { "role": "Story Assistance (Vol 9)", "node": { "name": { "full": "Some Helper", "alternative": [] } } },
                    { "role": "Original Creator", "node": { "name": { "full": "Conan Doyle", "alternative": [] } } } ] } } ] } } }
                """;

        assertThat(new AniListMetadataProvider().parseNames(body)).contains(new SeriesNames(
                List.of("Gokushufudou", "La voie du tablier"), List.of("Kousuke Oono", "Kosuke Ono")));
        assertThat(new AniListMetadataProvider().parseNames("{ \"data\": { \"Page\": { \"media\": [] } } }")).isEmpty();
    }

    @Test
    void the_works_of_an_author_leave_out_what_they_only_assisted_on_or_inspired() throws Exception {
        String body = """
                { "data": { "Page": { "staff": [ { "staffMedia": { "edges": [
                  { "staffRole": "Story & Art (vols 1-41)", "node": { "id": 1, "title": { "romaji": "Berserk" } } },
                  { "staffRole": "Assistant", "node": { "id": 2, "title": { "romaji": "Hajime no Ippo" } } },
                  { "staffRole": "Original Creator", "node": { "id": 3, "title": { "romaji": "Honoo Ryuu" } } },
                  { "staffRole": "Art", "node": { "id": 4, "title": { "romaji": "Japan" } } },
                  { "staffRole": "Story", "node": { "id": 5, "isAdult": true, "title": { "romaji": "Explicit" } } }
                ] } } ] } } }
                """;

        assertThat(new AniListMetadataProvider().parseWorksOfAuthor(body)).extracting(MetadataCandidate::title)
                .containsExactly("Berserk", "Japan");
    }
}
