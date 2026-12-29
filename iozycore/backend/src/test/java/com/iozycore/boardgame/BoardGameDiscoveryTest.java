package com.iozycore.boardgame;

import com.iozycore.boardgame.bgg.BggCollectionItem;
import com.iozycore.boardgame.bgg.BggHotListFetcher;
import com.iozycore.boardgame.bgg.BggThing;
import com.iozycore.boardgame.bgg.BggThingFetcher;
import com.iozycore.core.application.insights.OwnedWorks;
import com.iozycore.core.domain.catalog.Entity;
import com.iozycore.core.domain.catalog.EntityTypeFixtures;
import com.iozycore.core.domain.insights.DiscoveryCandidate;
import com.iozycore.core.metadata.SourceUnavailableException;
import com.iozycore.core.testing.InMemoryEntityRepository;
import com.iozycore.core.testing.InMemoryExperienceRepository;
import com.iozycore.core.testing.InMemoryOwnershipRepository;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Stream;

import static com.iozycore.core.testing.OwnedWorksFixtures.everythingOwnedIn;
import static org.assertj.core.api.Assertions.assertThat;

/** Ideas of board games: the hot games closest to an owned one. The id of a game here is its title. */
class BoardGameDiscoveryTest {

    private final InMemoryEntityRepository entities = new InMemoryEntityRepository();

    @Test
    void the_closest_comes_first_and_names_the_owned_game_it_looks_like() {
        game("Azul");
        game("Ark Nova");
        Map<String, Set<String>> traits = Map.of(
                "Azul", Set.of("Abstract", "Tiles", "Drafting"),
                "Ark Nova", Set.of("Animals", "Cards", "Solo"),
                "Sagrada", Set.of("Abstract", "Drafting"),
                "Wingspan", Set.of("Animals", "Cards", "Solo"),
                "Dune", Set.of("Science Fiction", "Cards"));

        List<DiscoveryCandidate> ideas = discovery(traits, "Azul", "Sagrada", "Dune", "Wingspan")
                .discover(EntityTypeFixtures.BOARD_GAME);

        // Azul is owned; Dune only shares one trait.
        assertThat(ideas).extracting(DiscoveryCandidate::title).containsExactly("Wingspan", "Sagrada");
        assertThat(ideas).extracting(DiscoveryCandidate::reason).containsExactly("Proche de Ark Nova", "Proche de Azul");
        assertThat(ideas.get(0).imageUrl()).isEqualTo("https://img/Wingspan");
    }

    @Test
    void a_game_with_no_answer_is_skipped_and_the_others_stay() {
        game("Azul");
        Map<String, Set<String>> traits = Map.of(
                "Azul", Set.of("Abstract", "Tiles"), "Sagrada", Set.of("Abstract", "Tiles"));

        assertThat(discovery(traits, "Silent", "Sagrada").discover(EntityTypeFixtures.BOARD_GAME))
                .extracting(DiscoveryCandidate::title).containsExactly("Sagrada");
    }

    @Test
    void a_silent_hot_list_gives_no_idea_and_no_error() {
        game("Azul");

        assertThat(discovery(Map.of("Azul", Set.of("Abstract", "Tiles")), (String[]) null)
                .discover(EntityTypeFixtures.BOARD_GAME)).isEmpty();
    }

    @Test
    void does_not_start_from_the_games_of_other_accounts() {
        game("Azul");
        BoardGameDiscovery discovery = new BoardGameDiscovery(
                new OwnedWorks(entities, new InMemoryOwnershipRepository(), new InMemoryExperienceRepository()),
                new StubThings(Map.of("Azul", Set.of("A", "B"), "Sagrada", Set.of("A", "B"))), new StubHotList("Sagrada"));

        assertThat(discovery.discover(EntityTypeFixtures.BOARD_GAME)).isEmpty();
    }

    private void game(String title) {
        Entity game = Entity.create(EntityTypeFixtures.BOARD_GAME.id(), title);
        game.setAttribute("bggId", title);
        entities.save(game);
    }

    private BoardGameDiscovery discovery(Map<String, Set<String>> traits, String... hot) {
        return new BoardGameDiscovery(everythingOwnedIn(entities), new StubThings(traits), new StubHotList(hot));
    }

    private static class StubThings extends BggThingFetcher {
        private final Map<String, Set<String>> traits;

        StubThings(Map<String, Set<String>> traits) {
            this.traits = traits;
        }

        @Override
        public BggThing fetchThing(String bggId) {
            if (!traits.containsKey(bggId)) {
                throw new SourceUnavailableException("BGG answered 503 for /thing?id=" + bggId);
            }
            return new BggThing("https://img/" + bggId, null, null, null, null, List.of(), traits.get(bggId), List.of());
        }
    }

    private static class StubHotList extends BggHotListFetcher {
        private final String[] titles;

        StubHotList(String... titles) {
            this.titles = titles;
        }

        @Override
        public List<BggCollectionItem> fetchHotBoardGames() {
            if (titles == null) {
                throw new SourceUnavailableException("BGG answered 503 for /hot");
            }
            return Stream.of(titles).map(title -> new BggCollectionItem(title, title, null)).toList();
        }
    }
}
