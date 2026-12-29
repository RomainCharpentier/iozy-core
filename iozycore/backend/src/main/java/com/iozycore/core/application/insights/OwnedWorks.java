package com.iozycore.core.application.insights;

import com.iozycore.core.domain.catalog.Entity;
import com.iozycore.core.domain.catalog.EntityRepository;
import com.iozycore.core.domain.experience.ExperienceRepository;
import com.iozycore.core.domain.experience.MyRatings;
import com.iozycore.core.domain.ownership.Ownership;
import com.iozycore.core.domain.ownership.OwnershipRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/**
 * The works of one type that the current account really owns.
 *
 * <p>The catalog is shared by all accounts: a work exists there as soon as
 * someone added it, wished it or followed it. Only an active ownership says
 * that this account has it, and ownerships are read for the current account
 * only. Discovery sources start from here, so that "similar to what you own"
 * never comes from another account's shelf.
 */
@Component
@RequiredArgsConstructor
public class OwnedWorks {

    /** A work with no rating counts like one rated between 6 and 7: owned, so probably liked. */
    private static final double UNRATED = 0.8;

    private final EntityRepository entityRepository;
    private final OwnershipRepository ownershipRepository;
    private final ExperienceRepository experienceRepository;

    /** An owned work and how much an idea may lean on it: 2 when rated 10, close to 0 when rated 5. */
    public record Liked(Entity work, double weight) {
    }

    public List<Entity> ofType(UUID entityTypeId) {
        Set<UUID> ownedIds = ownershipRepository.findAll().stream()
                .filter(Ownership::isActive)
                .map(Ownership::entityId)
                .collect(Collectors.toSet());
        if (ownedIds.isEmpty()) {
            return List.of();
        }
        return withIds(entityTypeId, ownedIds);
    }

    /** These works of the catalog, for a caller that needs their attributes. */
    public List<Entity> withIds(UUID entityTypeId, Set<UUID> ids) {
        return entityRepository.findAllByType(entityTypeId).stream()
                .filter(entity -> ids.contains(entity.id()))
                .toList();
    }

    /** What an idea may start from: the best rated first, and nothing the account rated 4 or less. */
    public List<Liked> likedOfType(UUID entityTypeId) {
        Map<UUID, Integer> ratings = ratings();
        return ofType(entityTypeId).stream()
                .map(work -> new Liked(work, weight(ratings.get(work.id()))))
                .filter(liked -> liked.weight() > 0)
                .sorted(Comparator.comparingDouble(Liked::weight).reversed())
                .toList();
    }

    /** The ratings of the current account, by work id. */
    public Map<UUID, Integer> ratings() {
        return MyRatings.of(experienceRepository.findAll());
    }

    /** Zero or less: a work the account did not like. */
    public static double weight(Integer rating) {
        return rating == null ? UNRATED : (rating - 4) / 3.0;
    }

    /** Every spelling of a title: the collection often holds the French one, a source the Japanese one. */
    public static Stream<String> spellings(String title, Map<String, Object> attributes) {
        Map<String, Object> known = attributes == null ? Map.of() : attributes;
        return Stream.of(Optional.ofNullable(title), Optional.ofNullable(known.get("titleRomaji")),
                        Optional.ofNullable(known.get("titleEnglish")), Optional.ofNullable(known.get("titleJapanese")))
                .flatMap(Optional::stream)
                .filter(String.class::isInstance)
                .map(String.class::cast);
    }
}
