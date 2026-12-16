package com.iozycore.manga;

import com.iozycore.core.application.insights.DiscoverySource;
import com.iozycore.core.application.insights.OwnedWorks;
import com.iozycore.core.domain.catalog.Entity;
import com.iozycore.core.domain.catalog.EntityType;
import com.iozycore.core.domain.experience.Experience;
import com.iozycore.core.domain.experience.ExperienceRepository;
import com.iozycore.core.domain.insights.DiscoveryCandidate;
import com.iozycore.core.domain.shared.TexteRecherche;
import com.iozycore.core.metadata.MetadataCandidate;
import com.iozycore.core.metadata.SourceUnavailableException;
import com.iozycore.manga.metadata.anilist.AniListMetadataProvider;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Stream;

/**
 * Ideas of mangas: the other works of the authors the account owns, the best
 * rated first. AniList is the only source that lists the works of an author;
 * the others only search titles.
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class MangaDiscovery implements DiscoverySource {

    private static final int MAX_AUTHORS = 4;
    private static final int MAX_PER_AUTHOR = 2;
    /** Below this, an owned title ("Go") sits inside many others by chance. */
    private static final int MIN_TITLE_INSIDE = 4;

    private final OwnedWorks ownedWorks;
    private final ExperienceRepository experienceRepository;
    private final AniListMetadataProvider aniList;

    @Override
    public boolean supports(EntityType entityType) {
        return aniList.supports(entityType);
    }

    @Override
    public List<DiscoveryCandidate> discover(EntityType mangaType) {
        List<Entity> owned = ownedWorks.ofType(mangaType.id());
        Map<UUID, Integer> ratings = bestRatings();
        Map<String, Entity> favoriteByAuthor = new LinkedHashMap<>();
        owned.stream()
                .filter(work -> work.attributes().get("mangaka") instanceof String author && !author.isBlank())
                .sorted(Comparator.comparing((Entity work) -> ratings.getOrDefault(work.id(), 0)).reversed())
                .forEach(work -> favoriteByAuthor.putIfAbsent((String) work.attributes().get("mangaka"), work));
        Set<String> seen = new HashSet<>();
        owned.forEach(work -> titles(work.title(), work.attributes()).forEach(seen::add));

        List<DiscoveryCandidate> suggestions = new ArrayList<>();
        favoriteByAuthor.entrySet().stream().limit(MAX_AUTHORS).forEach(entry ->
                worksBy(entry.getKey()).stream()
                        .filter(candidate -> titles(candidate.title(), candidate.attributes())
                                .noneMatch(title -> alreadyThere(title, seen)))
                        .limit(MAX_PER_AUTHOR)
                        .forEach(candidate -> {
                            titles(candidate.title(), candidate.attributes()).forEach(seen::add);
                            // The French edition carries the English title more often than the romaji one.
                            suggestions.add(new DiscoveryCandidate(
                                    Objects.toString(candidate.attributes().get("titleEnglish"), candidate.title()),
                                    candidate.imageUrl(),
                                    "Du même auteur que " + entry.getValue().title()));
                        }));
        return suggestions;
    }

    /** The same work, or a spin-off of it ("Berserk: The Prototype"). */
    private static boolean alreadyThere(String title, Set<String> seen) {
        return seen.stream().anyMatch(known ->
                title.equals(known) || known.length() >= MIN_TITLE_INSIDE && title.contains(known));
    }

    /** Every spelling of a title: the collection often holds the French one, AniList the Japanese one. */
    private static Stream<String> titles(String title, Map<String, Object> attributes) {
        return Stream.of(title, attributes.get("titleRomaji"), attributes.get("titleEnglish"), attributes.get("titleJapanese"))
                .filter(String.class::isInstance)
                .map(spelling -> TexteRecherche.normaliser((String) spelling))
                .filter(spelling -> !spelling.isEmpty());
    }

    private List<MetadataCandidate> worksBy(String author) {
        try {
            return aniList.worksBy(author);
        } catch (SourceUnavailableException e) {
            log.warn(e.getMessage());
            return List.of();
        }
    }

    /** The best rating of each work, in ONE read - and not one per work. */
    private Map<UUID, Integer> bestRatings() {
        Map<UUID, Integer> ratings = new HashMap<>();
        for (Experience experience : experienceRepository.findAll()) {
            experience.rating().ifPresent(rating -> ratings.merge(experience.entityId(), rating, Math::max));
        }
        return ratings;
    }
}
