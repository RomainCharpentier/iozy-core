package com.iozycore.core.application.review;

import com.iozycore.core.application.review.CatalogueCheck.Question;
import com.iozycore.core.application.review.CatalogueCheck.Store;
import com.iozycore.core.domain.catalog.Entity;
import com.iozycore.core.domain.catalog.EntityTypeFixtures;
import com.iozycore.core.testing.InMemoryEntityRepository;
import com.iozycore.core.testing.InMemoryEntityTypeRepository;
import com.iozycore.videogame.VideoGameCatalogueFacts;
import com.iozycore.videogame.VideoGameShelfDetails;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

class CatalogueCheckTest {

    private static final Instant NOW = Instant.parse("2027-01-01T05:00:00Z");

    private final InMemoryEntityRepository entities = new InMemoryEntityRepository();
    private final WorkReviewServiceTest.Reviews reviews = new WorkReviewServiceTest.Reviews();
    private final Map<UUID, Store.Line> lines = new HashMap<>();
    private final CatalogueCheck check = new CatalogueCheck(new InMemoryEntityTypeRepository(EntityTypeFixtures.VIDEO_GAME),
            entities, List.of(new VideoGameShelfDetails()), List.of(new VideoGameCatalogueFacts()), reviews, new Store() {
                @Override
                public Map<UUID, Line> all() {
                    return Map.copyOf(lines);
                }

                @Override
                public void save(UUID entityId, Line line) {
                    lines.put(entityId, line);
                }
            });

    private Entity game(String title, Map<String, Object> attributes) {
        Entity game = Entity.create(EntityTypeFixtures.VIDEO_GAME.id(), title);
        game.mergeAttributes(attributes);
        return entities.save(game);
    }

    private static Map<String, Object> solid(String frenchTitle) {
        return Map.of("igdbId", "1", "titleFrench", frenchTitle, "coverImageUrl", "https://x/y.jpg", "platforms", "Switch",
                "barcode", "0045496590741");
    }

    @Test
    void counts_each_question_and_names_the_weak_works() {
        game("Zelda", solid("ZELDA"));
        game("Stray", Map.of("igdbId", "2"));

        CatalogueCheck.Category games = check.report().get(0);

        assertThat(games.works()).isEqualTo(2);
        // No total for a game: the question is not asked.
        assertThat(games.answers()).extracting(CatalogueCheck.Answer::question).containsExactly(Question.IDENTITY,
                Question.FRENCH_TITLE, Question.IMAGE, Question.COPY, Question.CODE);
        assertThat(games.answers().get(0).weak()).isEmpty();
        assertThat(games.answers().get(2).weak()).extracting(CatalogueCheck.Weak::title).containsExactly("Stray");
    }

    @Test
    void a_work_that_got_worse_is_put_to_check_once() {
        Entity game = game("Zelda", solid("Zelda"));
        game("Never solid", Map.of());
        assertThat(check.run(NOW)).isZero();

        game.removeAttribute("coverImageUrl");
        entities.save(game);
        assertThat(check.run(NOW)).isEqualTo(1);
        assertThat(reviews.pending()).singleElement().satisfies(line -> {
            assertThat(line.entityId()).isEqualTo(game.id());
            assertThat(line.doubt()).isEqualTo("A perdu son image");
        });

        // The administrator said it is right as it is: it does not come back every night.
        reviews.confirm(game.id());
        assertThat(check.run(NOW)).isZero();
    }

    @Test
    void another_name_in_france_is_put_to_check_once() {
        Entity game = game("Ticket to Ride", solid("Les Aventuriers du Rail"));
        assertThat(check.run(NOW)).isEqualTo(1);
        assertThat(reviews.pending().get(0).doubt()).isEqualTo("Vendu en France sous le titre « Les Aventuriers du Rail »");
        assertThat(check.report().get(0).answers().get(1).weak().get(0).frenchTitle()).isEqualTo("Les Aventuriers du Rail");
        reviews.confirm(game.id());
        assertThat(check.run(NOW)).isZero();
    }
}
