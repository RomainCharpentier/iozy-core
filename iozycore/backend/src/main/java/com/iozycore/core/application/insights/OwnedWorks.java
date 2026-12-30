package com.iozycore.core.application.insights;

import com.iozycore.core.domain.catalog.Entity;
import com.iozycore.core.domain.catalog.EntityRepository;
import com.iozycore.core.domain.experience.Experience;
import com.iozycore.core.domain.experience.ExperienceRepository;
import com.iozycore.core.domain.experience.MyRatings;
import com.iozycore.core.domain.ownership.Ownership;
import com.iozycore.core.domain.ownership.OwnershipRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/**
 * The works the current account really has, and those it lived elsewhere: read
 * at the library, played at a friend's. Both say what it likes, and neither is
 * proposed to it.
 *
 * <p>The catalog is shared by all accounts: a work exists there as soon as
 * someone added it, wished it or followed it. Only an active ownership or an
 * experience says that this account knows it, and both are read for the current
 * account only. Discovery sources start from here, so that "similar to what you own"
 * never comes from another account's shelf.
 */
@Component
@RequiredArgsConstructor
public class OwnedWorks {

    /** A work with no rating counts like one rated between 6 and 7: owned, so probably liked. */
    private static final double UNRATED = 0.8;
    /** From this rating, a work lived without being owned is one the account liked. */
    private static final int LIKED = 6;

    private final EntityRepository entityRepository;
    private final OwnershipRepository ownershipRepository;
    private final ExperienceRepository experienceRepository;

    /** A liked work and how much an idea may lean on it: 2 when rated 10, close to 0 when rated 5. */
    public record Liked(Entity work, double weight) {
    }

    /** The works of one type the account knows, owned or not: none of them is an idea. */
    public List<Entity> ofType(UUID entityTypeId) {
        Set<UUID> known = ownedIds();
        experienceRepository.findAll().stream().map(Experience::entityId).forEach(known::add);
        return known.isEmpty() ? List.of() : withIds(entityTypeId, known);
    }

    /** The works read or played without being owned, of every type. */
    public List<Entity> livedElsewhere() {
        Set<UUID> lived = experienceRepository.findAll().stream().map(Experience::entityId).collect(Collectors.toSet());
        lived.removeAll(ownedIds());
        return lived.isEmpty() ? List.of() : entityRepository.findAllById(lived);
    }

    private Set<UUID> ownedIds() {
        return ownershipRepository.findAll().stream()
                .filter(Ownership::isActive)
                .map(Ownership::entityId)
                .collect(Collectors.toCollection(HashSet::new));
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
        Set<UUID> owned = ownedIds();
        return ofType(entityTypeId).stream()
                // Owned without a rating: probably liked. Only known: it takes a good rating to say so.
                .filter(work -> owned.contains(work.id()) || isLiked(ratings.get(work.id())))
                .map(work -> new Liked(work, weight(ratings.get(work.id()))))
                .filter(liked -> liked.weight() > 0)
                .sorted(Comparator.comparingDouble(Liked::weight).reversed())
                .toList();
    }

    /** The ratings of the current account, by work id. */
    public Map<UUID, Integer> ratings() {
        return MyRatings.of(experienceRepository.findAll());
    }

    public static boolean isLiked(Integer rating) {
        return rating != null && rating >= LIKED;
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
