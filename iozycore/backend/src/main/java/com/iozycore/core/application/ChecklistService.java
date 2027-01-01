package com.iozycore.core.application;

import com.iozycore.core.application.review.WorkReviewService;
import com.iozycore.core.domain.catalog.Entity;
import com.iozycore.core.domain.catalog.EntityRepository;
import com.iozycore.core.domain.catalog.EntityType;
import com.iozycore.core.domain.catalog.Variant;
import com.iozycore.core.domain.shared.Barcodes;
import com.iozycore.core.domain.work.DefaultWorkElements;
import com.iozycore.core.metadata.CategorySources;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

/**
 * A list to tick: every element a work has, owned or not, typed or brought by someone who knows it.
 * It gives a total to what no source covers, stamps or lucky charms.
 */
@Service
@RequiredArgsConstructor
public class ChecklistService {

    static final int MAX_ITEMS = 2000;

    private final EntityRepository entities;
    private final EntityTypeLookup entityTypes;
    private final List<CategorySources> universes;

    /** @param title may be empty when there is a number: the element is then called by it */
    public record Item(String title, Integer number, String year, String code, String imageUrl) {
    }

    public record Result(int added, int completed) {
    }

    /** An element already there, by its number or else by its name, is completed: bringing a list twice adds nothing. */
    @Transactional
    public Result add(UUID entityId, List<Item> items) {
        if (items == null || items.isEmpty() || items.size() > MAX_ITEMS) {
            throw new IllegalArgumentException("Une liste compte de 1 à " + MAX_ITEMS + " éléments.");
        }
        Entity work = entities.findById(entityId).orElseThrow(() -> new NotFoundException("Œuvre introuvable."));
        EntityType type = entityTypes.require(work.entityTypeId());
        if (universes.stream().filter(universe -> !universe.takesLists()).flatMap(universe -> universe.sources().stream())
                .anyMatch(source -> source.typeCode().equals(type.code()))) {
            throw new IllegalStateException("Cette catégorie connaît déjà ses éléments.");
        }
        int added = 0;
        int completed = 0;
        for (Item item : items) {
            Map<String, Object> typed = attributes(item);
            String title = item.title() == null ? "" : item.title().trim();
            if (title.isEmpty() && item.number() == null) {
                throw new IllegalArgumentException("Un élément a un titre ou un numéro.");
            }
            Optional<Variant> there = find(work, title, item.number());
            if (there.isPresent()) {
                if (!there.get().attributes().entrySet().containsAll(typed.entrySet())) {
                    work.typeVariantAttributes(there.get().id(), typed);
                    completed++;
                }
                continue;
            }
            String label = title.isEmpty() ? "N° " + item.number() : title;
            // Two stamps of one name are two elements.
            Variant element = work.addVariant(work.findVariantByLabel(label).isEmpty() ? label : label + " (" + item.number() + ")", Map.of());
            work.typeVariantAttributes(element.id(), typed);
            added++;
        }
        entities.save(work);
        return new Result(added, completed);
    }

    private static Optional<Variant> find(Entity work, String title, Integer number) {
        return number == null ? work.findVariantByLabel(title) : work.variants().stream()
                .filter(element -> number.equals(DefaultWorkElements.numberOf(element.attributes()))).findFirst();
    }

    private static Map<String, Object> attributes(Item item) {
        Map<String, Object> typed = new HashMap<>();
        if (item.number() != null) {
            typed.put("volumeNumber", item.number());
        }
        if (isText(item.year())) {
            typed.put("yearPublished", item.year().trim());
        }
        if (isText(item.code())) {
            typed.put(Barcodes.ATTRIBUTE, Barcodes.normalize(item.code()).orElseThrow(
                    () -> new IllegalArgumentException("Ce code-barres n'est pas lisible : " + item.code().trim())));
        }
        if (isText(item.imageUrl())) {
            typed.put("coverImageUrl", item.imageUrl().trim());
        }
        WorkReviewService.requireReadable(typed);
        return typed;
    }

    private static boolean isText(String text) {
        return text != null && !text.isBlank();
    }
}
