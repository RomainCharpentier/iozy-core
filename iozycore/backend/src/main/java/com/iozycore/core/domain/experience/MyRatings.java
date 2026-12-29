package com.iozycore.core.domain.experience;

import java.time.LocalDate;
import java.util.Collection;
import java.util.Comparator;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * The rating each work shows on its page, by the rule of the web (myReviewOf): the
 * latest experience of the WHOLE work that says something, or else the latest.
 */
public final class MyRatings {

    /** The one that carries my review comes first; the id settles a tie, as text like on the web. */
    private static final Comparator<Experience> CARRIES_MY_REVIEW = Comparator
            .comparing((Experience experience) -> !saysSomething(experience))
            .thenComparing(Experience::occurredAt, Comparator.<LocalDate>reverseOrder())
            .thenComparing(experience -> experience.id().toString());

    private MyRatings() {
    }

    /** By work id: the experience whose rating and comment the work shows. */
    public static Map<UUID, Experience> reviews(Collection<Experience> experiences) {
        return experiences.stream()
                .filter(experience -> experience.variantId().isEmpty())
                .collect(Collectors.toMap(Experience::entityId, Function.identity(),
                        (a, b) -> CARRIES_MY_REVIEW.compare(a, b) <= 0 ? a : b));
    }

    /** By work id. A work without a rating is not in the map. */
    public static Map<UUID, Integer> of(Collection<Experience> experiences) {
        Map<UUID, Integer> ratings = new HashMap<>();
        reviews(experiences).forEach((id, experience) -> experience.rating().ifPresent(rating -> ratings.put(id, rating)));
        return ratings;
    }

    private static boolean saysSomething(Experience experience) {
        return experience.rating().isPresent() || (experience.comment() != null && !experience.comment().isEmpty());
    }
}
