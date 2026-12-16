package com.iozycore.core.application.merge;

import com.iozycore.core.application.EntityReferenceCounter;
import com.iozycore.core.application.EntityReferenceCounter.EntityReferences;
import com.iozycore.core.application.NotFoundException;
import com.iozycore.core.domain.catalog.Entity;
import com.iozycore.core.domain.catalog.EntityRepository;
import com.iozycore.core.domain.catalog.EntityType;
import com.iozycore.core.domain.catalog.EntityTypeRepository;
import com.iozycore.core.domain.catalog.Variant;
import com.iozycore.core.domain.shared.TexteRecherche;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Stream;

/**
 * Two pages of one work become one. New duplicates are refused when a work is
 * added or renamed; this is for the ones that already exist.
 *
 * <p>Never automatic: an administrator chooses the pair and the page that stays.
 * There is no way back, so everything happens in one transaction.
 */
@Service
@RequiredArgsConstructor
public class WorkMergeService {

    private static final List<String> TITLES = List.of("originalTitle", "titleEnglish", "titleRomaji");

    private final EntityRepository entities;
    private final EntityTypeRepository entityTypes;
    private final EntityReferenceCounter referenceCounter;
    private final WorkMergeStore store;
    private final List<WorkMergeHook> hooks;

    /** A work and what hangs on it, all accounts together. */
    public record WeighedWork(Entity work, EntityReferences references) {
        long weight() {
            return references.ownerships() + references.experiences() + references.wishes();
        }
    }

    /** {@code kept}: the one that holds the most, so the one that moves the least. */
    public record Pair(WeighedWork kept, WeighedWork absorbed) {
    }

    @Transactional(readOnly = true)
    public WeighedWork weigh(UUID id) {
        return weigh(get(id));
    }

    /**
     * The works of one category that share a title (in any language) or the number
     * of a source - never two works a source numbers differently. One pair per work: in a group of three, the third one shows up
     * again once the first two are merged.
     */
    @Transactional(readOnly = true)
    public List<Pair> likelyPairs() {
        List<Pair> pairs = new ArrayList<>();
        for (EntityType type : entityTypes.findAll()) {
            Map<String, Entity> firstByClue = new HashMap<>();
            for (Entity work : entities.findAllByType(type.id())) {
                Entity twin = null;
                for (String clue : clues(work)) {
                    Entity first = firstByClue.putIfAbsent(clue, work);
                    twin = twin == null ? first : twin;
                }
                if (twin != null && sameSourceNumber(twin.attributes(), work.attributes()).orElse(true)) {
                    WeighedWork one = weigh(twin);
                    WeighedWork other = weigh(work);
                    pairs.add(other.weight() > one.weight() ? new Pair(other, one) : new Pair(one, other));
                }
            }
        }
        return pairs;
    }

    @Transactional
    public void merge(UUID keptId, UUID absorbedId) {
        if (keptId.equals(absorbedId)) {
            throw new IllegalArgumentException("Choisis deux œuvres différentes.");
        }
        store.lock(keptId, absorbedId);
        Entity kept = get(keptId);
        Entity absorbed = get(absorbedId);
        if (!kept.entityTypeId().equals(absorbed.entityTypeId())) {
            throw new IllegalStateException("Ces deux œuvres ne sont pas de la même catégorie.");
        }

        Map<UUID, UUID> sameVolumes = sameVolumes(kept, absorbed);
        store.move(keptId, absorbedId, sameVolumes);
        hooks.forEach(hook -> hook.afterMove(keptId, absorbedId, sameVolumes));
        store.deleteAbsorbed(absorbedId);
    }

    /**
     * The number of the source decides when both have one, the label otherwise: two
     * expansions may share a short label ("Promo"), and must not become one.
     */
    static Map<UUID, UUID> sameVolumes(Entity kept, Entity absorbed) {
        Map<UUID, UUID> same = new HashMap<>();
        List<Variant> free = new ArrayList<>(kept.variants());
        for (Variant volume : absorbed.variants()) {
            free.stream()
                    .filter(candidate -> sameSourceNumber(candidate.attributes(), volume.attributes())
                            .orElseGet(() -> candidate.label().equalsIgnoreCase(volume.label())))
                    .findFirst()
                    .ifPresent(candidate -> {
                        same.put(volume.id(), candidate.id());
                        free.remove(candidate);
                    });
        }
        return same;
    }

    /** Empty when the two have no source in common; a single different number is enough to tell them apart. */
    private static Optional<Boolean> sameSourceNumber(Map<String, Object> one, Map<String, Object> other) {
        return one.keySet().stream().filter(key -> key.endsWith("Id"))
                .filter(key -> !String.valueOf(one.get(key)).isBlank() && !String.valueOf(other.getOrDefault(key, "")).isBlank())
                .map(key -> String.valueOf(one.get(key)).equals(String.valueOf(other.get(key))))
                .reduce(Boolean::logicalAnd);
    }

    private Entity get(UUID id) {
        return entities.findById(id).orElseThrow(() -> new NotFoundException("Entité introuvable : " + id));
    }

    private WeighedWork weigh(Entity work) {
        return new WeighedWork(work, referenceCounter.count(work.id()));
    }

    private static Set<String> clues(Entity work) {
        Set<String> clues = new LinkedHashSet<>();
        Stream.concat(Stream.of(work.title()), TITLES.stream().map(work.attributes()::get))
                .filter(String.class::isInstance)
                .map(title -> TexteRecherche.normaliser((String) title))
                .filter(title -> !title.isBlank())
                .forEach(title -> clues.add("title " + title));
        // malId, igdbId, bggId...: the number a source gives to the work.
        work.attributes().forEach((key, value) -> {
            if (key.endsWith("Id") && !String.valueOf(value).isBlank()) {
                clues.add(key + " " + value);
            }
        });
        return clues;
    }
}
