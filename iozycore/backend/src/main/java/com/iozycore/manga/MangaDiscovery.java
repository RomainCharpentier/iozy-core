package com.iozycore.manga;

import com.iozycore.core.application.insights.DiscoverySource;
import com.iozycore.core.application.insights.OwnedWorks;
import com.iozycore.core.domain.catalog.Entity;
import com.iozycore.core.domain.catalog.EntityRepository;
import com.iozycore.core.domain.catalog.EntityType;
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
import java.util.stream.Stream;

/**
 * Ideas of mangas: what the readers of the liked works recommend on AniList. A
 * work with many votes, or recommended from several liked works, comes first.
 * When the readers say nothing, the other works of the liked authors.
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class MangaDiscovery implements DiscoverySource {

    /** Fewer votes than this is the advice of a few people only. */
    private static final int MIN_VOTES = 15;
    private static final int MAX_WORKS_ASKED = 50;
    /** The works named in a reason. */
    private static final int MAX_REASONS = 3;
    private static final int MAX_AUTHORS = 4;
    private static final int MAX_PER_AUTHOR = 2;
    /** Below this, an owned title ("Go") sits inside many others by chance. */
    private static final int MIN_TITLE_INSIDE = 4;

    private final OwnedWorks ownedWorks;
    private final EntityRepository entityRepository;
    private final AniListMetadataProvider aniList;

    @Override
    public boolean supports(EntityType entityType) {
        return aniList.supports(entityType);
    }

    @Override
    public List<DiscoveryCandidate> discover(EntityType mangaType) {
        List<OwnedWorks.Liked> liked = ownedWorks.likedOfType(mangaType.id());
        Set<String> seen = ownedTitles(mangaType);
        List<DiscoveryCandidate> picked = pickedByReaders(mangaType, liked, seen);
        return picked.isEmpty() ? fromTheSameAuthors(liked, seen) : picked;
    }

    @Override
    public List<DiscoveryCandidate> likedWith(EntityType mangaType, Entity work) {
        Set<String> seen = ownedTitles(mangaType);
        titles(work.title(), work.attributes()).forEach(seen::add);
        return pickedByReaders(mangaType, List.of(new OwnedWorks.Liked(work, 1)), seen);
    }

    private Set<String> ownedTitles(EntityType mangaType) {
        Set<String> seen = new HashSet<>();
        ownedWorks.ofType(mangaType.id()).forEach(work -> titles(work.title(), work.attributes()).forEach(seen::add));
        return seen;
    }

    @Override
    public boolean leads() {
        return true;
    }

    /** One recommended work, with the liked works that recommend it. */
    private static final class Pick {
        private final MetadataCandidate work;
        private double score;
        private final Map<Entity, Double> shares = new HashMap<>();

        private Pick(MetadataCandidate work) {
            this.work = work;
        }

        private void add(double share, Entity from) {
            score += share;
            shares.merge(from, share, Double::sum);
        }

        /** The liked works that recommend it, the one that weighs most first. */
        private List<Entity> reasons() {
            return shares.entrySet().stream()
                    .sorted(Map.Entry.<Entity, Double>comparingByValue().reversed()
                            .thenComparing(entry -> entry.getKey().title()))
                    .limit(MAX_REASONS).map(Map.Entry::getKey).toList();
        }
    }

    private List<DiscoveryCandidate> pickedByReaders(EntityType mangaType, List<OwnedWorks.Liked> liked, Set<String> owned) {
        Map<String, OwnedWorks.Liked> byMalId = new LinkedHashMap<>();
        liked.stream().filter(one -> malId(one.work()).matches("\\d{1,9}")).limit(MAX_WORKS_ASKED)
                .forEach(one -> byMalId.putIfAbsent(malId(one.work()), one));
        if (byMalId.isEmpty()) {
            return List.of();
        }
        Map<String, Pick> picks = new LinkedHashMap<>();
        for (AniListMetadataProvider.ReaderPick pick : readersOf(byMalId.keySet())) {
            OwnedWorks.Liked from = byMalId.get(pick.fromMalId());
            if (from != null && pick.votes() >= MIN_VOTES && titles(pick.work().title(), pick.work().attributes())
                    .noneMatch(title -> alreadyThere(title, owned))) {
                // The logarithm: a very read manga has ten times the votes, not ten times the interest.
                picks.computeIfAbsent(pick.work().externalId(), id -> new Pick(pick.work()))
                        .add(Math.log(pick.votes()) * from.weight(), from.work());
            }
        }
        // The catalog often has the French title, and the account may already wish the work under it.
        Map<String, String> catalogTitles = new HashMap<>();
        entityRepository.findAllByType(mangaType.id()).forEach(work -> catalogTitles.put(malId(work), work.title()));
        // The best pick of each liked work, then the second of each: one great favorite does not take all the places.
        Map<Pick, Integer> turn = new HashMap<>();
        Map<Entity, Integer> given = new HashMap<>();
        List<Pick> best = picks.values().stream()
                .sorted(Comparator.comparingDouble((Pick pick) -> pick.score).reversed()).toList();
        best.forEach(pick -> turn.put(pick, given.merge(pick.reasons().getFirst(), 1, Integer::sum)));
        return best.stream()
                .sorted(Comparator.comparing(turn::get))
                .map(pick -> new DiscoveryCandidate(
                        catalogTitles.getOrDefault(Objects.toString(pick.work.attributes().get("malId"), "-"), shownTitle(pick.work)),
                        pick.work.imageUrl(), "Conseillé par les lecteurs de " + listed(pick.reasons()), pick.work.attributes()))
                .toList();
    }

    /** "Berserk", "Berserk et Monster", "Berserk, Monster et Pluto". */
    private static String listed(List<Entity> works) {
        List<String> titles = works.stream().map(Entity::title).toList();
        int last = titles.size() - 1;
        return last == 0 ? titles.getFirst() : String.join(", ", titles.subList(0, last)) + " et " + titles.get(last);
    }

    private static String malId(Entity work) {
        return Objects.toString(work.attributes().get("malId"), "");
    }

    /** The French edition carries the English title more often than the romaji one. */
    private static String shownTitle(MetadataCandidate work) {
        return Objects.toString(work.attributes().get("titleEnglish"), work.title());
    }

    private List<DiscoveryCandidate> fromTheSameAuthors(List<OwnedWorks.Liked> liked, Set<String> seen) {
        Map<String, Entity> favoriteByAuthor = new LinkedHashMap<>();
        liked.stream().map(OwnedWorks.Liked::work)
                .filter(work -> work.attributes().get("mangaka") instanceof String author && !author.isBlank())
                .forEach(work -> favoriteByAuthor.putIfAbsent((String) work.attributes().get("mangaka"), work));

        List<DiscoveryCandidate> suggestions = new ArrayList<>();
        favoriteByAuthor.entrySet().stream().limit(MAX_AUTHORS).forEach(entry ->
                worksBy(entry.getKey()).stream()
                        .filter(candidate -> titles(candidate.title(), candidate.attributes())
                                .noneMatch(title -> alreadyThere(title, seen)))
                        .limit(MAX_PER_AUTHOR)
                        .forEach(candidate -> {
                            titles(candidate.title(), candidate.attributes()).forEach(seen::add);
                            suggestions.add(new DiscoveryCandidate(shownTitle(candidate), candidate.imageUrl(),
                                    "Du même auteur que " + entry.getValue().title(), candidate.attributes()));
                        }));
        return suggestions;
    }

    /** The same work, or a spin-off of it ("Berserk: The Prototype"). */
    private static boolean alreadyThere(String title, Set<String> seen) {
        return seen.stream().anyMatch(known ->
                title.equals(known) || known.length() >= MIN_TITLE_INSIDE && title.contains(known));
    }

    private static Stream<String> titles(String title, Map<String, Object> attributes) {
        return OwnedWorks.spellings(title, attributes)
                .map(TexteRecherche::normaliser)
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

    private List<AniListMetadataProvider.ReaderPick> readersOf(Set<String> malIds) {
        try {
            return aniList.pickedByReadersOf(malIds.stream().map(Integer::valueOf).toList());
        } catch (SourceUnavailableException e) {
            log.warn(e.getMessage());
            return List.of();
        }
    }
}
