package com.iozycore.core.application.review;

import com.iozycore.core.application.ShelfDetailsSource;
import com.iozycore.core.domain.catalog.Entity;
import com.iozycore.core.domain.catalog.EntityRepository;
import com.iozycore.core.domain.catalog.EntityType;
import com.iozycore.core.domain.catalog.EntityTypeRepository;
import com.iozycore.core.domain.catalog.SourceIds;
import com.iozycore.core.domain.shared.Barcodes;
import com.iozycore.core.domain.shared.TexteRecherche;
import com.iozycore.core.metadata.general.WikidataTitles;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.ArrayList;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Predicate;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/**
 * The six questions a solid work answers (docs/produit/17-strategie-catalogue.md), counted per category.
 * Once a day, a work that lost an answer, or that bears another name in France, joins the works to check.
 */
@Service
@RequiredArgsConstructor
public class CatalogueCheck {

    private static final Logger log = LoggerFactory.getLogger(CatalogueCheck.class);

    public enum Question {
        IDENTITY("son identifiant"), FRENCH_TITLE("son titre français"), IMAGE("son image"), COPY("son édition"),
        TOTAL("son total"), CODE("son code-barres");

        private final String words;

        Question(String words) {
            this.words = words;
        }

        private int bit() {
            return 1 << ordinal();
        }
    }

    /** What only a universe knows of its works: the copy and the total. A question left out is not asked. */
    public interface Facts {

        String entityTypeCode();

        Map<UUID, Map<Question, Boolean>> answersOf(List<Entity> works);
    }

    /** What the last check said of each work. */
    public interface Store {

        /** @param reported the questions already put to check, never put back while they stay without an answer */
        record Line(int solid, int reported) {
        }

        Map<UUID, Line> all();

        void save(UUID entityId, Line line);
    }

    /** @param frenchTitle the name it bears in France, when it is not the one shown; null otherwise */
    public record Weak(UUID id, String title, String frenchTitle) {
    }

    public record Answer(Question question, int asked, List<Weak> weak) {
    }

    public record Category(UUID entityTypeId, int works, List<Answer> answers) {
    }

    private record Checked(Entity work, Map<Question, Boolean> answers) {
    }

    private final EntityTypeRepository entityTypes;
    private final EntityRepository entities;
    private final List<ShelfDetailsSource> universes;
    private final List<Facts> facts;
    private final WorkReviewStore reviews;
    private final Store store;

    /** Read on the spot: a work just corrected is right at once. */
    public List<Category> report() {
        return entityTypes.findAll().stream().map(type -> {
            List<Checked> checked = check(type);
            return new Category(type.id(), checked.size(), Stream.of(Question.values())
                    .filter(question -> checked.stream().anyMatch(line -> line.answers().containsKey(question)))
                    .map(question -> answer(question, checked)).toList());
        }).filter(category -> category.works() > 0).toList();
    }

    private static Answer answer(Question question, List<Checked> checked) {
        List<Checked> asked = checked.stream().filter(line -> line.answers().containsKey(question)).toList();
        return new Answer(question, asked.size(), asked.stream().filter(line -> !line.answers().get(question))
                .map(line -> new Weak(line.work().id(), line.work().title(),
                        question == Question.FRENCH_TITLE ? otherFrenchTitle(line.work()) : null)).toList());
    }

    @Scheduled(initialDelayString = "${iozycore.catalogue-check.initial-delay-ms:600000}",
               fixedDelayString = "${iozycore.catalogue-check.every-ms:86400000}")
    public void scheduled() {
        try {
            log.info("Catalogue check: {} works to look at", run(Instant.now()));
        } catch (RuntimeException e) {
            log.warn("The check of the catalogue failed: {}", e.toString());
        }
    }

    /** @return how many works were put to check */
    public int run(Instant now) {
        Map<UUID, Store.Line> before = store.all();
        int toLookAt = 0;
        for (EntityType type : entityTypes.findAll()) {
            for (Checked line : check(type)) {
                UUID id = line.work().id();
                Store.Line last = before.getOrDefault(id, new Store.Line(0, 0));
                int solid = bits(line, answer -> answer);
                int weak = bits(line, answer -> !answer);
                String frenchTitle = otherFrenchTitle(line.work());
                int news = (last.solid() & weak | (frenchTitle == null ? 0 : Question.FRENCH_TITLE.bit())) & ~last.reported();
                // A work that waits already keeps its own reason.
                if (news != 0 && !reviews.isPending(id)) {
                    reviews.add(id, now);
                    reviews.asked(id, now, reason(news, frenchTitle));
                    toLookAt++;
                }
                Store.Line next = new Store.Line(solid, (last.reported() | news) & weak);
                if (!next.equals(before.get(id))) {
                    store.save(id, next);
                }
            }
        }
        return toLookAt;
    }

    private static String reason(int news, String frenchTitle) {
        List<String> reasons = new ArrayList<>();
        String lost = Stream.of(Question.values()).filter(question -> (news & question.bit()) != 0)
                .filter(question -> question != Question.FRENCH_TITLE || frenchTitle == null)
                .map(question -> question.words).collect(Collectors.joining(", "));
        if (frenchTitle != null && (news & Question.FRENCH_TITLE.bit()) != 0) {
            reasons.add("Vendu en France sous le titre « " + frenchTitle + " »");
        }
        if (!lost.isEmpty()) {
            reasons.add("A perdu " + lost);
        }
        return String.join(" · ", reasons);
    }

    private static int bits(Checked line, Predicate<Boolean> kept) {
        return line.answers().entrySet().stream().filter(entry -> kept.test(entry.getValue()))
                .mapToInt(entry -> entry.getKey().bit()).sum();
    }

    private List<Checked> check(EntityType type) {
        List<Entity> works = entities.findAllByType(type.id());
        boolean hasSources = universes.stream().anyMatch(universe -> universe.entityTypeCode().equals(type.code()));
        Map<UUID, Map<Question, Boolean>> known = facts.stream().filter(source -> source.entityTypeCode().equals(type.code()))
                .findFirst().map(source -> source.answersOf(works)).orElse(Map.of());
        return works.stream().map(work -> {
            Map<Question, Boolean> answers = new EnumMap<>(Question.class);
            if (hasSources) {
                answers.put(Question.IDENTITY, !SourceIds.of(work.attributes()).isEmpty());
                answers.put(Question.FRENCH_TITLE, has(work.attributes(), WikidataTitles.FRENCH_TITLE) && otherFrenchTitle(work) == null);
            }
            answers.put(Question.IMAGE, has(work.attributes(), "coverImageUrl") && everyVolumeHas(work, "coverImageUrl"));
            answers.put(Question.CODE, work.variants().isEmpty() ? has(work.attributes(), Barcodes.ATTRIBUTE)
                    : everyVolumeHas(work, Barcodes.ATTRIBUTE));
            answers.putAll(known.getOrDefault(work.id(), Map.of()));
            return new Checked(work, answers);
        }).toList();
    }

    private static String otherFrenchTitle(Entity work) {
        return work.attributes().get(WikidataTitles.FRENCH_TITLE) instanceof String french && !french.isBlank()
                && !TexteRecherche.pourRecherche(french).equals(TexteRecherche.pourRecherche(work.title())) ? french : null;
    }

    private static boolean everyVolumeHas(Entity work, String key) {
        return work.variants().stream().allMatch(volume -> has(volume.attributes(), key));
    }

    private static boolean has(Map<String, Object> attributes, String key) {
        return attributes.get(key) instanceof String text && !text.isBlank();
    }
}
