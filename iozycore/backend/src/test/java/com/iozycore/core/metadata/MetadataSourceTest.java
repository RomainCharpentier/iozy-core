package com.iozycore.core.metadata;

import com.iozycore.core.domain.catalog.EntityTypeFixtures;
import com.iozycore.manga.metadata.MangaSources;
import com.iozycore.manga.metadata.jikan.JikanMetadataProvider;
import org.junit.jupiter.api.Test;

import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;

class MetadataSourceTest {

    @Test
    void a_source_switched_off_is_not_asked_and_the_others_still_are() {
        var withoutJikan = EntityTypeFixtures.MANGA.withDisabledSources(Set.of("JIKAN"));

        assertThat(new JikanMetadataProvider().supports(EntityTypeFixtures.MANGA)).isTrue();
        assertThat(new JikanMetadataProvider().supports(withoutJikan)).isFalse();
        assertThat(MangaSources.ANILIST.feeds(withoutJikan)).isTrue();
        assertThat(MangaSources.ANILIST.feeds(EntityTypeFixtures.BOARD_GAME)).isFalse();
    }

    @Test
    void renaming_the_type_keeps_its_sources_off() {
        var renamed = EntityTypeFixtures.MANGA.withDisabledSources(Set.of("JIKAN"))
                .withUpdatedFields("BD", Set.of(), Set.of());

        assertThat(renamed.disabledSources()).containsExactly("JIKAN");
    }
}
