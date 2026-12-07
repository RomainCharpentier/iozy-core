package com.iozycore.core.application.home;

import org.junit.jupiter.api.Test;

import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;

/** An idea is shown only when its reason names a work the person has. */
class GuideServiceTest {

    private static final Set<String> COLLECTION = Set.of(
            GuideService.normalized("Monster"), GuideService.normalized("Terraforming Mars"), GuideService.normalized("Go"));

    @Test
    void keeps_a_reason_that_names_a_work_of_the_collection_whatever_its_spelling() {
        assertThat(GuideService.citesAWork("Comme tu as adoré Monster, plonge dans ce suspense.", COLLECTION)).isTrue();
        assertThat(GuideService.citesAWork("Si tu aimes TERRAFORMING-MARS, ce jeu est pour toi.", COLLECTION)).isTrue();
    }

    @Test
    void drops_a_reason_that_names_nothing_of_the_collection() {
        assertThat(GuideService.citesAWork("Non applicable, aucune œuvre similaire.", COLLECTION)).isFalse();
        assertThat(GuideService.citesAWork("", COLLECTION)).isFalse();
        assertThat(GuideService.citesAWork(null, COLLECTION)).isFalse();
    }

    @Test
    void does_not_count_a_title_too_short_to_be_named_on_purpose() {
        // "Go" sits inside many words ("gourmand", "Godzilla"): it proves nothing.
        assertThat(GuideService.citesAWork("Un jeu gourmand en stratégie.", COLLECTION)).isFalse();
    }
}
