package com.iozycore.videogame;

import com.iozycore.core.application.insights.OwnedWorks;
import com.iozycore.core.domain.catalog.Entity;
import com.iozycore.core.domain.catalog.EntityTypeFixtures;
import com.iozycore.core.domain.experience.Experience;
import com.iozycore.core.domain.insights.DiscoveryCandidate;
import com.iozycore.core.domain.ownership.Ownership;
import com.iozycore.core.metadata.MetadataCandidate;
import com.iozycore.core.metadata.SourceUnavailableException;
import com.iozycore.core.testing.InMemoryEntityRepository;
import com.iozycore.core.testing.InMemoryExperienceRepository;
import com.iozycore.core.testing.InMemoryOwnershipRepository;
import com.iozycore.videogame.igdb.IgdbSimilarGamesFetcher;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.stream.Stream;

import static com.iozycore.core.testing.OwnedWorksFixtures.everythingOwnedIn;
import static com.iozycore.core.testing.OwnedWorksFixtures.owned;
import static org.assertj.core.api.Assertions.assertThat;

/** Ideas of video games: what IGDB calls similar to the owned ones. */
class VideoGameDiscoveryTest {

    private final InMemoryEntityRepository entities = new InMemoryEntityRepository();
    private final StubIgdb igdb = new StubIgdb();

    @Test
    void names_the_owned_game_and_leaves_out_what_is_owned() {
        game("Hollow Knight", "8123");
        igdb.answers = Map.of("8123", games("Hollow Knight", "Tunic"));

        List<DiscoveryCandidate> ideas = new VideoGameDiscovery(everythingOwnedIn(entities), igdb)
                .discover(EntityTypeFixtures.VIDEO_GAME);

        assertThat(ideas).singleElement().satisfies(idea -> {
            assertThat(idea.title()).isEqualTo("Tunic");
            assertThat(idea.reason()).isEqualTo("Proche de Hollow Knight");
        });
    }

    @Test
    void one_owned_game_does_not_take_all_the_places_and_an_idea_comes_once() {
        game("Hollow Knight", "1");
        game("Celeste", "2");
        igdb.answers = Map.of("1", games("Tunic", "Ori", "Blasphemous"), "2", games("Tunic", "Ori", "Gris"));

        assertThat(new VideoGameDiscovery(everythingOwnedIn(entities), igdb).discover(EntityTypeFixtures.VIDEO_GAME))
                .extracting(DiscoveryCandidate::title).containsExactlyInAnyOrder("Tunic", "Ori", "Gris");
    }

    @Test
    void a_silent_source_or_a_game_typed_by_hand_gives_no_idea_and_no_error() {
        entities.save(Entity.create(EntityTypeFixtures.VIDEO_GAME.id(), "Typed by hand"));
        VideoGameDiscovery discovery = new VideoGameDiscovery(everythingOwnedIn(entities), igdb);
        assertThat(discovery.discover(EntityTypeFixtures.VIDEO_GAME)).isEmpty();
        assertThat(igdb.asked).isEmpty();

        game("Hollow Knight", "8123");
        igdb.answers = null;
        assertThat(discovery.discover(EntityTypeFixtures.VIDEO_GAME)).isEmpty();
        assertThat(igdb.asked).containsExactly("8123");
    }

    @Test
    void starts_from_what_this_account_still_owns_not_from_the_shared_catalog() {
        Entity mine = game("Hollow Knight", "1");
        game("Celeste", "2"); // in the catalog, not owned here
        Entity gone = game("Gris", "3");
        InMemoryOwnershipRepository ownerships = new InMemoryOwnershipRepository();
        ownerships.save(owned(mine));
        Ownership sold = owned(gone);
        sold.markSold();
        ownerships.save(sold);

        new VideoGameDiscovery(new OwnedWorks(entities, ownerships, new InMemoryExperienceRepository()), igdb).discover(EntityTypeFixtures.VIDEO_GAME);

        assertThat(igdb.asked).containsExactly("1");
    }

    @Test
    void starts_from_the_best_rated_games_and_never_from_a_disliked_one() {
        game("Hollow Knight", "1");
        Entity loved = game("Celeste", "2");
        Entity disliked = game("Gris", "3");
        InMemoryExperienceRepository experiences = new InMemoryExperienceRepository();
        experiences.save(Experience.record_(loved.id(), null, "COMPLETED", LocalDate.now(), 9, null));
        experiences.save(Experience.record_(disliked.id(), null, "COMPLETED", LocalDate.now(), 4, null));

        new VideoGameDiscovery(everythingOwnedIn(entities, experiences), igdb).discover(EntityTypeFixtures.VIDEO_GAME);

        assertThat(igdb.asked).containsExactly("2", "1");
    }

    @Test
    void finds_games_close_to_one_that_is_not_in_the_catalog_and_never_asks_with_a_strange_id() {
        igdb.answers = Map.of("8123", games("Tunic", "Ori"));
        VideoGameDiscovery discovery = new VideoGameDiscovery(everythingOwnedIn(entities), igdb);
        Entity named = Entity.create(EntityTypeFixtures.VIDEO_GAME.id(), "Hollow Knight");
        named.setAttribute("igdbId", "8123");
        assertThat(discovery.closeTo(EntityTypeFixtures.VIDEO_GAME, named)).extracting(DiscoveryCandidate::title).containsExactly("Tunic", "Ori");

        named.setAttribute("igdbId", "1; fields *");
        assertThat(discovery.closeTo(EntityTypeFixtures.VIDEO_GAME, named)).isEmpty();
        assertThat(igdb.asked).containsExactly("8123");
    }

    private Entity game(String title, String igdbId) {
        Entity game = Entity.create(EntityTypeFixtures.VIDEO_GAME.id(), title);
        game.setAttribute("igdbId", igdbId);
        entities.save(game);
        return game;
    }

    private static List<MetadataCandidate> games(String... titles) {
        return Stream.of(titles).map(title -> new MetadataCandidate("IGDB", title, title, null, Map.of())).toList();
    }

    private static class StubIgdb extends IgdbSimilarGamesFetcher {
        Map<String, List<MetadataCandidate>> answers = Map.of();
        final List<String> asked = new ArrayList<>();

        StubIgdb() {
            super(null);
        }

        @Override
        public List<MetadataCandidate> fetchSimilarGames(String igdbId) {
            asked.add(igdbId);
            if (answers == null) {
                throw new SourceUnavailableException("IGDB answered 503");
            }
            return answers.getOrDefault(igdbId, List.of());
        }
    }
}
