package com.iozycore.core.application.work;

import com.iozycore.core.application.EntityService;
import com.iozycore.core.application.auth.UtilisateurCourant;
import com.iozycore.core.application.insights.DiscoverySource;
import com.iozycore.core.domain.catalog.Entity;
import com.iozycore.core.domain.catalog.EntityRepository;
import com.iozycore.core.domain.catalog.EntityType;
import com.iozycore.core.domain.catalog.EntityTypeRepository;
import com.iozycore.core.domain.insights.DiscoveryCandidate;
import com.iozycore.core.domain.insights.DismissedIdeas;
import com.iozycore.core.domain.shared.TexteRecherche;
import com.iozycore.core.domain.wishlist.WishlistEntry;
import com.iozycore.core.domain.wishlist.WishlistEntryRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.function.BiFunction;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/** The page of a work: what the people who like it also like, without what this account owns, wants or dismissed. */
@Service
@RequiredArgsConstructor
public class WorkLikedWithService {

    static final int MAX = 10;

    private final EntityService entityService;
    private final EntityTypeRepository entityTypes;
    private final List<DiscoverySource> discoveries;
    private final DismissedIdeas dismissed;
    private final WishlistEntryRepository wishes;
    private final EntityRepository entities;
    private final UtilisateurCourant currentUser;

    public List<DiscoveryCandidate> likedWith(UUID entityId) {
        Entity work = entityService.get(entityId);
        return kept(work, (source, type) -> source.likedWith(type, work));
    }

    /** What is close to a work just named by the account, which may have no page here: nothing is written. */
    public List<DiscoveryCandidate> closeTo(UUID entityTypeId, String title, Map<String, String> sourceIds) {
        if (entityTypeId == null || title == null || title.isBlank()) {
            throw new IllegalArgumentException("Il faut le type et le titre de l'œuvre.");
        }
        Entity work = Entity.create(entityTypeId, title);
        if (sourceIds != null) {
            sourceIds.forEach(work::setAttribute);
        }
        return kept(work, (source, type) -> source.closeTo(type, work));
    }

    private List<DiscoveryCandidate> kept(Entity work, BiFunction<DiscoverySource, EntityType, List<DiscoveryCandidate>> ask) {
        Stream<String> wanted = entities.findAllById(wishes.findAll().stream().map(WishlistEntry::entityId).distinct().toList())
                .stream().map(Entity::title);
        Set<String> known = Stream.concat(dismissed.of(currentUser.proprietaire()).stream(), wanted)
                .map(TexteRecherche::normaliser).collect(Collectors.toSet());
        return entityTypes.findById(work.entityTypeId()).stream()
                .flatMap(type -> discoveries.stream().filter(source -> source.supports(type))
                        .flatMap(source -> ask.apply(source, type).stream()))
                .filter(candidate -> !known.contains(TexteRecherche.normaliser(candidate.title())))
                .limit(MAX)
                .toList();
    }
}
