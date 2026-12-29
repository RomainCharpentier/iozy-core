package com.iozycore.core.application.share;

import com.iozycore.core.application.insights.SeriesProgressGateway;
import com.iozycore.core.application.share.SharedSpace.NewsKind;
import com.iozycore.core.application.share.SharedSpace.Reader;
import com.iozycore.core.application.share.SharedSpace.SharedNews;
import com.iozycore.core.domain.catalog.Entity;
import com.iozycore.core.domain.catalog.EntityTypeFixtures;
import com.iozycore.core.domain.experience.Experience;
import com.iozycore.core.testing.InMemoryEntityRepository;
import com.iozycore.core.testing.InMemoryEntityTypeRepository;
import com.iozycore.core.testing.InMemoryExperienceRepository;
import com.iozycore.core.testing.InMemoryOwnershipRepository;
import com.iozycore.core.testing.InMemoryTierListItemRepository;
import com.iozycore.core.testing.InMemoryTierListRepository;
import com.iozycore.core.testing.InMemoryWishlistEntryRepository;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

/** Who reads which rating and which comment in the activity of a profile. */
class SharedActivityOfProfileTest {

    private final InMemoryEntityRepository entities = new InMemoryEntityRepository();
    private final InMemoryExperienceRepository experiences = new InMemoryExperienceRepository();
    private final SharedSpaceQuery query = new SharedSpaceQuery(
            entities, new InMemoryEntityTypeRepository(EntityTypeFixtures.MANGA),
            new InMemoryOwnershipRepository(), new InMemoryWishlistEntryRepository(), new SeriesProgressGateway(List.of()),
            experiences, new InMemoryTierListRepository(), new InMemoryTierListItemRepository());

    private Entity read(String title, Integer rating, String comment, boolean shared) {
        Entity work = entities.save(Entity.create(EntityTypeFixtures.MANGA.id(), title));
        Experience experience = Experience.record_(work.id(), null, "READ", LocalDate.of(2025, 6, 7), rating, comment);
        experience.share(shared);
        experiences.save(experience);
        return work;
    }

    @Test
    void a_comment_opened_to_friends_reaches_a_friend_with_its_rating_and_no_one_else() {
        read("Monster", 10, "Un thriller parfait.", true);
        read("Azul", 7, "Entre nous.", false);

        assertThat(query.current(Reader.FRIEND, false).activity()).singleElement().satisfies(news -> {
            assertThat(news.title()).isEqualTo("Monster");
            assertThat(news.kind()).isEqualTo(NewsKind.RATED);
            assertThat(news.rating()).isEqualTo(10);
            assertThat(news.comment()).isEqualTo("Un thriller parfait.");
        });
        assertThat(query.current(Reader.VISITOR, false).activity()).isEmpty();
        assertThat(query.current(Reader.OWNER, false).activity()).extracting(SharedNews::comment)
                .containsExactlyInAnyOrder("Un thriller parfait.", "Entre nous.");
    }

    @Test
    void a_work_that_is_not_owned_never_shows_its_rating_to_a_visitor() {
        read("Akira", 3, null, false);

        assertThat(query.current(Reader.VISITOR, true).activity()).isEmpty();
        assertThat(query.current(Reader.VISITOR, true).ratings()).isEmpty();
    }

    @Test
    void a_work_read_twice_is_said_once_at_its_last_date() {
        Entity work = read("Pluto", 8, null, false);
        experiences.save(Experience.record_(work.id(), null, "READ", LocalDate.of(2026, 1, 2), 9, null));

        assertThat(query.current(Reader.OWNER, false).activity()).singleElement().satisfies(news -> {
            assertThat(news.rating()).isEqualTo(9);
            assertThat(news.day()).isEqualTo(LocalDate.of(2026, 1, 2));
        });
    }
}
