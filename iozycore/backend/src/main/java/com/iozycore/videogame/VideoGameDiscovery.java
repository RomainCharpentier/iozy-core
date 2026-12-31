package com.iozycore.videogame;

import com.iozycore.core.application.insights.DiscoverySource;
import com.iozycore.core.application.insights.OwnedWorks;
import com.iozycore.core.domain.catalog.Entity;
import com.iozycore.core.domain.catalog.EntityType;
import com.iozycore.core.domain.insights.DiscoveryCandidate;
import com.iozycore.core.domain.shared.TexteRecherche;
import com.iozycore.core.metadata.MetadataCandidate;
import com.iozycore.core.metadata.SourceUnavailableException;
import com.iozycore.videogame.igdb.IgdbSimilarGamesFetcher;
import com.iozycore.videogame.igdb.VideoGameSources;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * Ideas of video games: the ones IGDB calls similar to the owned ones. Only
 * games added from IGDB are examined: a game typed by hand has no IGDB id.
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class VideoGameDiscovery implements DiscoverySource {

    private static final int MAX_OWNED_GAMES_EXAMINED = 5;
    private static final int MAX_PER_OWNED_GAME = 2;

    private final OwnedWorks ownedWorks;
    private final IgdbSimilarGamesFetcher igdbSimilarGamesFetcher;

    @Override
    public boolean supports(EntityType entityType) {
        return VideoGameSources.IGDB.feeds(entityType);
    }

    @Override
    public List<DiscoveryCandidate> discover(EntityType entityType) {
        List<Entity> ownedGames = ownedWorks.ofType(entityType.id());
        Set<String> seen = new HashSet<>();
        ownedGames.forEach(game -> seen.add(TexteRecherche.normaliser(game.title())));
        // A game owned under its French title is recognised by its number.
        Set<Object> ownedIds = ownedGames.stream().map(game -> game.attributes().get("igdbId")).collect(Collectors.toSet());
        List<DiscoveryCandidate> suggestions = new ArrayList<>();
        ownedWorks.likedOfType(entityType.id()).stream()
                .map(OwnedWorks.Liked::work)
                .filter(game -> game.attributes().get("igdbId") instanceof String id && !id.isBlank())
                .limit(MAX_OWNED_GAMES_EXAMINED)
                .forEach(game -> similarTo(game).stream()
                        .filter(similar -> !ownedIds.contains(similar.externalId()))
                        .filter(similar -> seen.add(TexteRecherche.normaliser(similar.title())))
                        .limit(MAX_PER_OWNED_GAME)
                        .forEach(similar -> suggestions.add(new DiscoveryCandidate(
                                similar.title(), similar.imageUrl(), "Proche de " + game.title(), similar.attributes()))));
        return suggestions;
    }

    @Override
    public List<DiscoveryCandidate> closeTo(EntityType entityType, Entity work) {
        // The id comes from the browser and goes into the question asked to IGDB.
        if (!(work.attributes().get("igdbId") instanceof String id) || !id.matches("\\d{1,9}")) {
            return List.of();
        }
        return similarTo(work).stream()
                .map(similar -> new DiscoveryCandidate(similar.title(), similar.imageUrl(), "Proche de " + work.title(), similar.attributes()))
                .toList();
    }

    private List<MetadataCandidate> similarTo(Entity game) {
        try {
            return igdbSimilarGamesFetcher.fetchSimilarGames((String) game.attributes().get("igdbId"));
        } catch (SourceUnavailableException e) {
            log.warn("No similar game for '{}': {}", game.title(), e.getMessage());
            return List.of();
        }
    }
}
