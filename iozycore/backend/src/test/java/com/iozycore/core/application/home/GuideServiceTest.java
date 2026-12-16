package com.iozycore.core.application.home;

import com.iozycore.core.application.insights.DiscoverySource;
import com.iozycore.core.domain.catalog.EntityType;
import com.iozycore.core.domain.catalog.EntityTypeFixtures;
import com.iozycore.core.domain.insights.DiscoveryCandidate;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Set;
import java.util.stream.Stream;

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

    // ------------------------------------------ When the model gives nothing

    @Test
    void without_a_model_the_categories_take_turns_and_known_works_stay_out() {
        GuideService guide = guide(source(EntityTypeFixtures.MANGA, "Pluto", "Monster", "Happy"),
                source(EntityTypeFixtures.BOARD_GAME, "Cascadia"));

        GuideService.Recommendations ideas = guide.withoutModel(
                List.of(EntityTypeFixtures.MANGA, EntityTypeFixtures.BOARD_GAME), COLLECTION, "Rien.");

        assertThat(ideas.items()).extracting(GuideService.Recommendation::title).containsExactly("Pluto", "Cascadia", "Happy");
        assertThat(ideas.ai()).isFalse();
        assertThat(ideas.note()).isNull();
    }

    @Test
    void without_a_model_nor_an_idea_the_note_says_why() {
        GuideService.Recommendations ideas = guide().withoutModel(List.of(EntityTypeFixtures.MANGA), COLLECTION, "Pas de clé.");

        assertThat(ideas.items()).isEmpty();
        assertThat(ideas.note()).isEqualTo("Pas de clé.");
    }

    private static GuideService guide(DiscoverySource... sources) {
        return new GuideService(null, null, null, null, null, List.of(sources));
    }

    private static DiscoverySource source(EntityType covered, String... titles) {
        return new DiscoverySource() {
            @Override
            public boolean supports(EntityType type) {
                return type.id().equals(covered.id());
            }

            @Override
            public List<DiscoveryCandidate> discover(EntityType type) {
                return Stream.of(titles).map(title -> new DiscoveryCandidate(title, null, "Proche de Go")).toList();
            }
        };
    }
}
