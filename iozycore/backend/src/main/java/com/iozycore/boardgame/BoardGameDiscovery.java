package com.iozycore.boardgame;

import com.iozycore.boardgame.bgg.BggCollectionItem;
import com.iozycore.boardgame.bgg.BggHotListFetcher;
import com.iozycore.boardgame.bgg.BggThing;
import com.iozycore.boardgame.bgg.BggThingFetcher;
import com.iozycore.boardgame.bgg.BoardGameSources;
import com.iozycore.core.application.insights.DiscoverySource;
import com.iozycore.core.application.insights.OwnedWorks;
import com.iozycore.core.domain.catalog.Entity;
import com.iozycore.core.domain.catalog.EntityType;
import com.iozycore.core.domain.insights.DiscoveryCandidate;
import com.iozycore.core.domain.shared.TexteRecherche;
import com.iozycore.core.metadata.SourceUnavailableException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * Ideas of board games: the hot games of BGG that share the most categories
 * and mechanics with an owned one. Only games added from BGG are examined: a
 * game typed by hand has no BGG id. A call with no answer is skipped.
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class BoardGameDiscovery implements DiscoverySource {

    private static final int MAX_OWNED_GAMES_EXAMINED = 5;
    private static final int MAX_HOT_GAMES_EXAMINED = 12;
    /** One mechanic in common ("Dice Rolling") does not make two games close. */
    private static final int MIN_SHARED = 2;

    private final OwnedWorks ownedWorks;
    private final BggThingFetcher bggThingFetcher;
    private final BggHotListFetcher bggHotListFetcher;

    private record Close(DiscoveryCandidate candidate, long shared) {
    }

    @Override
    public boolean supports(EntityType entityType) {
        return BoardGameSources.BGG.feeds(entityType);
    }

    @Override
    public List<DiscoveryCandidate> discover(EntityType entityType) {
        List<Entity> ownedGames = ownedWorks.ofType(entityType.id());
        Map<String, Set<String>> traitsByOwnedTitle = new LinkedHashMap<>();
        ownedWorks.likedOfType(entityType.id()).stream()
                .map(OwnedWorks.Liked::work)
                .filter(game -> game.attributes().get("bggId") instanceof String id && !id.isBlank())
                .limit(MAX_OWNED_GAMES_EXAMINED)
                .forEach(game -> thing((String) game.attributes().get("bggId"))
                        .ifPresent(thing -> traitsByOwnedTitle.put(game.title(), thing.categoriesAndMechanics())));
        if (traitsByOwnedTitle.isEmpty()) {
            return List.of();
        }
        Set<String> ownedTitles = ownedGames.stream()
                .map(game -> TexteRecherche.normaliser(game.title()))
                .collect(Collectors.toSet());
        // A game owned under its French title is recognised by its number.
        Set<Object> ownedIds = ownedGames.stream().map(game -> game.attributes().get("bggId")).collect(Collectors.toSet());
        List<Close> found = new ArrayList<>();
        hotGames().stream()
                .filter(hot -> !ownedIds.contains(hot.externalId()))
                .filter(hot -> !ownedTitles.contains(TexteRecherche.normaliser(hot.title())))
                .limit(MAX_HOT_GAMES_EXAMINED)
                .forEach(hot -> thing(hot.externalId()).ifPresent(thing -> traitsByOwnedTitle.entrySet().stream()
                        .map(owned -> new Close(
                                new DiscoveryCandidate(hot.title(), thing.imageUrl(), "Proche de " + owned.getKey(),
                                        Map.of("bggId", hot.externalId())),
                                owned.getValue().stream().filter(thing.categoriesAndMechanics()::contains).count()))
                        .max(Comparator.comparingLong(Close::shared))
                        .filter(closest -> closest.shared() >= MIN_SHARED)
                        .ifPresent(found::add)));
        return found.stream()
                .sorted(Comparator.comparingLong(Close::shared).reversed())
                .map(Close::candidate)
                .toList();
    }

    private List<BggCollectionItem> hotGames() {
        try {
            return bggHotListFetcher.fetchHotBoardGames();
        } catch (SourceUnavailableException e) {
            log.warn("No hot board games: {}", e.getMessage());
            return List.of();
        }
    }

    private Optional<BggThing> thing(String bggId) {
        try {
            return Optional.of(bggThingFetcher.fetchThing(bggId));
        } catch (SourceUnavailableException e) {
            log.warn("No details for the board game {}: {}", bggId, e.getMessage());
            return Optional.empty();
        }
    }
}
