package com.iozycore.core.application.home;

import com.iozycore.core.gemini.GeminiRequests;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.JsonNode;
import com.iozycore.core.application.auth.UtilisateurCourant;
import com.iozycore.core.application.insights.DiscoverySource;
import com.iozycore.core.application.insights.OwnedWorks;
import com.iozycore.core.application.work.WorkReadModel;
import com.iozycore.core.domain.catalog.EntityType;
import com.iozycore.core.domain.catalog.EntityTypeRepository;
import com.iozycore.core.domain.insights.DismissedIdeas;
import com.iozycore.core.domain.catalog.Entity;
import com.iozycore.core.domain.shared.DefaultOwner;
import com.iozycore.core.metadata.MetadataCandidate;
import com.iozycore.core.metadata.MetadataDetailsService;
import com.iozycore.core.metadata.MetadataSearchService;
import com.iozycore.core.domain.work.WorkView;
import com.iozycore.core.application.DailyLimitReachedException;
import com.iozycore.core.gemini.AiAnswer;
import com.iozycore.core.gemini.AiCachePolicy;
import com.iozycore.core.gemini.AiResponseCache;
import com.iozycore.core.gemini.GeminiClient;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.text.Normalizer;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.function.Predicate;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/**
 * Recommendations for the home page: works the account does not own and may
 * like. A universe that leads (the votes of readers, for mangas) gives its own
 * ideas. For the other types, a language model proposes titles from the
 * collection and the catalog sources confirm each one. When the model gives
 * nothing (no key, quota spent), all the universes propose by themselves.
 */
@Service
public class GuideService {

    private static final Logger log = LoggerFactory.getLogger(GuideService.class);
    private static final ZoneId ZONE = ZoneId.of("Europe/Paris");
    static final int MAX_ANSWER = 700;
    static final int MAX_WORKS = 80;
    private final WorkReadModel works;
    private final EntityTypeRepository entityTypes;
    private final MetadataSearchService search;
    private final MetadataDetailsService details;
    private final GeminiClient gemini;
    private final OwnedWorks ownedWorks;
    private final List<DiscoverySource> discoveries;
    private final DismissedIdeas dismissed;
    private final UtilisateurCourant currentUser;
    private final AiResponseCache cache;
    private final IdeaPitches pitches;
    private final Clock clock;
    private final ObjectMapper objectMapper = GeminiRequests.ANSWER_MAPPER;

    public GuideService(WorkReadModel works, EntityTypeRepository entityTypes, MetadataSearchService search,
                        MetadataDetailsService details, GeminiClient gemini, OwnedWorks ownedWorks,
                        List<DiscoverySource> discoveries, DismissedIdeas dismissed, UtilisateurCourant currentUser,
                        AiResponseCache cache, IdeaPitches pitches) {
        this.works = works;
        this.entityTypes = entityTypes;
        this.search = search;
        this.details = details;
        this.gemini = gemini;
        this.ownedWorks = ownedWorks;
        this.discoveries = discoveries;
        this.dismissed = dismissed;
        this.currentUser = currentUser;
        this.cache = cache;
        this.pitches = pitches;
        this.clock = Clock.system(ZONE);
    }

    // Asked with a margin, because the catalog sources drop the titles they cannot confirm.
    static final int ASKED = 14;
    static final int CONFIRMED = 8;
    /** The home page shows one, a row, then rows by liked work; "Pas pour moi" also uses them up. */
    static final int KEPT = 40;
    /** The ideas whose text is written before the visit: two questions to the model. */
    private static final int WRITTEN_AHEAD = 2 * IdeaPitches.PER_QUESTION;
    /** The ideas that follow a rating: a few, before those of the day. */
    private static final int FROM_ONE_WORK = 6;

    /** One day for this account; a change in its collection changes the question, so it asks again. */
    static final AiCachePolicy CACHE = AiCachePolicy.perAccount("HOME_IDEAS", 2, Duration.ofDays(1));

    /** The whole list of a day, confirmed: read again without asking the model nor the sources. */
    private static final String READY = "HOME_IDEAS_READY";
    private static final int READY_VERSION = 1;
    /** Two days: the list of yesterday at once is better than the one of today in 40 seconds. */
    private static final Duration READY_TTL = Duration.ofDays(2);
    /** With fewer left, new ones are worth the wait. */
    private static final int ENOUGH = 5;
    /** The first works change everything, so each of them has its own list (NEWCOMER in the web client). */
    private static final int FIRST_WORKS = 3;
    /** A day starts when nobody is up: what is prepared at 4 is for the morning. */
    private static final int DAY_STARTS_AT = 4;

    static final String RECOMMEND = """
            Voici la collection d'une personne. Propose %d œuvres qu'elle \
            n'a pas et qu'elle a de bonnes chances d'aimer, d'après ce qu'elle possède (ce dont elle a beaucoup \
            de tomes compte davantage) et surtout d'après ses notes sur 10.
            Règles impératives :
            - Uniquement des œuvres qui existent réellement et sont connues ; de préférence disponibles en français.
            - Aucune œuvre déjà dans la collection, aucune suite directe, aucun tome ou extension d'une œuvre listée.
            - Une œuvre notée 4 ou moins ne lui a pas plu : ne propose rien qui lui ressemble, ne la cite jamais.
            - « type » reprend exactement un de ces libellés : %s. Répartis les propositions entre eux à peu près \
            comme la collection.
            - « pourquoi » est une seule phrase courte, en français, qui tutoie la personne et cite une ou deux \
            œuvres de sa collection qui justifient la proposition. Pas d'emoji.
            Réponds uniquement par cet objet JSON, sans rien autour :
            {"recommandations": [{"titre": "<titre>", "type": "<libellé>", "pourquoi": "<phrase>"}]}

            COLLECTION :
            %s
            """;

    /**
     * One recommended work: found in the catalog sources, with the reason the model gave. The
     * attributes are those of the source, so that "Je l'ai" creates a full page without a search.
     */
    public record Recommendation(String title, UUID entityTypeId, String imageUrl, String why,
                                 Map<String, Object> attributes, IdeaPitches.Pitch pitch) {

        Recommendation with(IdeaPitches.Pitch known) {
            return new Recommendation(title, entityTypeId, imageUrl, why, attributes, known);
        }
    }

    /** A work the account liked without owning it: a reason may name it, and its page shows it. */
    public record LovedWork(UUID entityId, UUID entityTypeId, String title, String cover, int rating) {
    }

    /** The recommendations, false when they only stand in for a silent model, and why the list may be empty. */
    public record Recommendations(List<Recommendation> items, boolean ai, String note, List<LovedWork> loved) {

        Recommendations(List<Recommendation> items, boolean ai, String note) {
            this(items, ai, note, List.of());
        }
    }

    /** What this account has, wants, lived or refused: nothing of it is proposed. */
    private record Known(List<WorkView> works, List<WorkView> owned, List<Entity> livedElsewhere, Map<UUID, Integer> ratings,
                         List<EntityType> usedTypes, Map<UUID, EntityType> typesById, Set<String> titles, List<String> refused) {

        boolean has(Recommendation idea) {
            return clues(idea.title(), idea.attributes()).stream().anyMatch(titles::contains);
        }
    }

    /**
     * Works the account does not own and may like. The types whose universe
     * leads do not need the model. For the others it proposes titles from the
     * collection, and each one is looked up in the catalog sources of its type.
     * A title no source knows is dropped: the model can invent a work, the
     * sources cannot. When this leaves nothing, see {@link #withoutModel}.
     */
    public Recommendations recommend() {
        UUID owner = currentUser.proprietaire();
        Known known = known(owner);
        Recommendations found = ready(owner, known, Instant.MIN).orElseGet(() -> find(owner, known));
        List<LovedWork> loved = known.livedElsewhere().stream()
                .filter(work -> OwnedWorks.isLiked(known.ratings().get(work.id())))
                .map(work -> new LovedWork(work.id(), work.entityTypeId(), work.title(),
                        work.attributes().get("coverImageUrl") instanceof String url && !url.isBlank() ? url : null,
                        known.ratings().get(work.id())))
                .toList();
        return new Recommendations(pitches.attach(owner, found.items()), found.ai(), found.note(), loved);
    }

    /**
     * The ideas that start from this one work, just rated: no question to the model, so that the
     * next idea follows the rating at once.
     */
    public List<Recommendation> from(UUID entityId) {
        UUID owner = currentUser.proprietaire();
        Known known = known(owner);
        return known.usedTypes().stream()
                .flatMap(type -> ownedWorks.withIds(type.id(), Set.of(entityId)).stream()
                        .flatMap(work -> pitches.attach(owner, ideasOf(type, source -> true, known.titles())).stream()
                                .filter(idea -> citesAWork(idea.why(), Set.of(normalized(work.title())), Set.of()))))
                .limit(FROM_ONE_WORK)
                .toList();
    }

    /** The texts of ideas that have none yet (see {@link IdeaPitches}). */
    public List<IdeaPitches.Pitch> pitches(List<IdeaPitches.Work> ideas) {
        return pitches.write(currentUser.proprietaire(), ideas);
    }

    /** The day of the ideas: it starts at 4 in the morning. */
    LocalDate today() {
        return clock.instant().atZone(ZONE).minusHours(DAY_STARTS_AT).toLocalDate();
    }

    /**
     * Finds the ideas of the day and writes the texts of the first ones, ahead of the visit. Run on
     * behalf of the account.
     *
     * @return false when the model stayed silent: worth another try later
     */
    boolean prepare(UUID owner) {
        Known known = known(owner);
        Instant dayStart = today().atTime(DAY_STARTS_AT, 0).atZone(ZONE).toInstant();
        Recommendations found = ready(owner, known, dayStart).orElseGet(() -> find(owner, known));
        List<IdeaPitches.Work> first = found.items().stream().limit(WRITTEN_AHEAD)
                .map(idea -> new IdeaPitches.Work(idea.title(), idea.entityTypeId())).toList();
        for (int from = 0; from < first.size(); from += IdeaPitches.PER_QUESTION) {
            if (pitches.write(owner, first.subList(from, Math.min(first.size(), from + IdeaPitches.PER_QUESTION))).contains(null)) {
                return false;
            }
        }
        return found.ai() || known.owned().isEmpty();
    }

    /** The list kept for this account, without what it answered since; empty when it is too old or almost used up. */
    private Optional<Recommendations> ready(UUID owner, Known known, Instant notBefore) {
        if (known.owned().isEmpty()) {
            return Optional.empty();
        }
        return cache.find(readyKey(known), owner, clock.instant())
                .filter(entry -> !entry.createdAt().isBefore(notBefore))
                .map(entry -> objectMapper.readValue(entry.answer(), Recommendations.class))
                .map(kept -> new Recommendations(kept.items().stream().filter(idea -> !known.has(idea)).toList(), true, null))
                .filter(kept -> kept.items().size() >= ENOUGH);
    }

    private static String readyKey(Known known) {
        return IdeaPitches.sha256(READY + "\n" + READY_VERSION + "\n" + Math.min(known.owned().size(), FIRST_WORKS));
    }

    private Recommendations find(UUID owner, Known known) {
        Recommendations found = search(known);
        // A list that only stands in for a silent model is not kept: the model may answer at the next visit.
        if (found.ai() && !found.items().isEmpty() && owner != null && !DefaultOwner.PERSONNE.equals(owner)) {
            Instant now = clock.instant();
            cache.store(readyKey(known), owner, READY, gemini.model(), READY_VERSION, objectMapper.writeValueAsString(found),
                    now, now.plus(READY_TTL));
        }
        return found;
    }

    private Known known(UUID owner) {
        List<WorkView> known = works.works();
        List<WorkView> owned = known.stream().filter(work -> work.ownedCount() > 0).toList();
        Map<UUID, EntityType> typesById = entityTypes.findAll().stream()
                .collect(Collectors.toMap(EntityType::id, Function.identity()));
        List<EntityType> usedTypes = owned.stream().map(WorkView::entityTypeId).distinct()
                .map(typesById::get).filter(java.util.Objects::nonNull).toList();
        Set<String> knownTitles = known.stream().map(work -> normalized(work.title())).collect(Collectors.toSet());
        // Owned or wished, under every title and under the number a source gives it.
        Set<UUID> knownIds = known.stream().map(WorkView::entityId).collect(Collectors.toSet());
        List<Entity> livedElsewhere = ownedWorks.livedElsewhere();
        livedElsewhere.forEach(work -> knownIds.add(work.id()));
        usedTypes.stream().flatMap(type -> ownedWorks.withIds(type.id(), knownIds).stream())
                .forEach(work -> knownTitles.addAll(clues(work.title(), work.attributes())));
        List<String> refused = dismissed.of(owner);
        refused.stream().map(GuideService::normalized).filter(title -> !title.isEmpty()).forEach(knownTitles::add);
        return new Known(known, owned, livedElsewhere, ownedWorks.ratings(), usedTypes, typesById, knownTitles, refused);
    }

    private Recommendations search(Known known) {
        if (known.owned().isEmpty()) {
            return new Recommendations(List.of(), false, "Ajoute quelques œuvres pour recevoir des recommandations.");
        }
        List<EntityType> usedTypes = known.usedTypes();
        Set<String> knownTitles = known.titles();
        Map<UUID, Integer> ratings = known.ratings();
        Map<UUID, List<Recommendation>> led = new HashMap<>();
        for (EntityType type : usedTypes) {
            List<Recommendation> ideas = ideasOf(type, DiscoverySource::leads, knownTitles);
            if (!ideas.isEmpty()) {
                led.put(type.id(), ideas);
            }
        }
        List<EntityType> askedTypes = usedTypes.stream().filter(type -> !led.containsKey(type.id())).toList();
        if (askedTypes.isEmpty()) {
            return new Recommendations(mixed(usedTypes, led), true, null);
        }
        if (!gemini.isConfigured()) {
            return withoutModel(usedTypes, led, knownTitles, "Les recommandations demandent une clé Gemini, absente ici.");
        }
        String labels = askedTypes.stream().map(type -> "« " + type.label() + " »").collect(Collectors.joining(", "));
        List<Taste> tastes = tastes(known);
        // The best rated first: past the limit, the model misses the least liked ones.
        String lines = tastes.stream()
                .sorted(Comparator.comparingDouble((Taste work) -> OwnedWorks.weight(work.rating())).reversed())
                .limit(MAX_WORKS)
                .map(work -> "- [" + label(known.typesById().get(work.entityTypeId())) + "] " + work.title()
                        + " (" + (work.owned() > 0 ? "possédés " + work.owned() : "déjà connue, pas possédée")
                        + (work.rating() != null ? ", note " + work.rating() + "/10" : "") + ")")
                .collect(Collectors.joining("\n"));
        String livedOnly = known.livedElsewhere().stream().filter(work -> !ratings.containsKey(work.id()))
                .map(Entity::title).collect(Collectors.joining(", "));
        String wished = known.works().stream().filter(work -> work.ownedCount() == 0 && work.wishedCount() > 0)
                .map(WorkView::title).collect(Collectors.joining(", "));
        String collection = lines + (wished.isEmpty() ? "" : "\nDÉJÀ DANS SES ENVIES (à ne pas proposer) : " + wished)
                + (livedOnly.isEmpty() ? "" : "\nDÉJÀ CONNUES (à ne pas proposer) : " + livedOnly)
                + (known.refused().isEmpty() ? "" : "\nÉCARTÉES (à ne pas proposer) : " + String.join(", ", known.refused()));
        AiAnswer<JsonNode> answer = gemini.ask(CACHE, RECOMMEND.formatted(ASKED, labels, collection),
                text -> Optional.of(objectMapper.readTree(text).path("recommandations")).filter(ideas -> !ideas.isEmpty()));
        if (!answer.hasValue()) {
            return withoutModel(usedTypes, led, knownTitles, answer.quotaExceeded() ? DailyLimitReachedException.MESSAGE
                    : "L'IA ne répond pas pour l'instant : réessaie plus tard.");
        }
        Map<Boolean, Set<String>> byTaste = tastes.stream().collect(Collectors.partitioningBy(
                work -> OwnedWorks.weight(work.rating()) > 0,
                Collectors.mapping(work -> normalized(work.title()), Collectors.toSet())));
        List<Recommendation> kept = verified(answer.value(), askedTypes, knownTitles, byTaste.get(true), byTaste.get(false));
        if (kept.isEmpty()) {
            return withoutModel(usedTypes, led, knownTitles, "Rien de sûr aujourd'hui : d'autres idées demain.");
        }
        Map<UUID, List<Recommendation>> all = new HashMap<>(led);
        all.putAll(kept.stream().collect(Collectors.groupingBy(Recommendation::entityTypeId)));
        return new Recommendations(mixed(usedTypes, all), true, null);
    }

    /** One line of the question: an owned work, or one the account rated without owning it. */
    private record Taste(UUID entityTypeId, String title, int owned, Integer rating) {
    }

    private static List<Taste> tastes(Known known) {
        return Stream.concat(
                known.owned().stream().map(work -> new Taste(work.entityTypeId(), work.title(), work.ownedCount(),
                        known.ratings().get(work.entityId()))),
                known.livedElsewhere().stream().filter(work -> known.ratings().containsKey(work.id()))
                        .map(work -> new Taste(work.entityTypeId(), work.title(), 0, known.ratings().get(work.id())))).toList();
    }

    /** "Pas pour moi": this title is not proposed again. */
    public void dismiss(String title) {
        if (title == null || title.isBlank() || title.length() > DismissedIdeas.MAX_TITLE) {
            throw new IllegalArgumentException("Il faut le titre de l'idée à écarter.");
        }
        dismissed.add(currentUser.proprietaire(), title);
    }

    public void takeBack(String title) {
        dismissed.remove(currentUser.proprietaire(), title);
    }

    /**
     * The ideas the universes give by themselves, the ones that lead already
     * asked. The note is only for an empty list.
     */
    Recommendations withoutModel(List<EntityType> usedTypes, Map<UUID, List<Recommendation>> led,
                                 Set<String> knownTitles, String whenEmpty) {
        Map<UUID, List<Recommendation>> ideas = new HashMap<>(led);
        usedTypes.stream().filter(type -> !led.containsKey(type.id()))
                .forEach(type -> ideas.put(type.id(), ideasOf(type, source -> !source.leads(), knownTitles)));
        List<Recommendation> kept = mixed(usedTypes, ideas);
        return new Recommendations(kept, false, kept.isEmpty() ? whenEmpty : null);
    }

    private List<Recommendation> ideasOf(EntityType type, Predicate<DiscoverySource> wanted, Set<String> knownTitles) {
        Set<String> seen = new HashSet<>(knownTitles);
        return discoveries.stream().filter(source -> source.supports(type)).filter(wanted)
                .flatMap(source -> source.discover(type).stream())
                // In any language: the shown title changes when the shared catalog learns the French one.
                .filter(candidate -> spellings(candidate.title(), candidate.attributes()).stream().noneMatch(knownTitles::contains))
                .filter(candidate -> seen.add(normalized(candidate.title())))
                .map(candidate -> new Recommendation(candidate.title(), type.id(), candidate.imageUrl(),
                        candidate.reason(), candidate.attributes(), null))
                .toList();
    }

    /** One idea of each type in turn, so that the list mixes the categories. */
    private static List<Recommendation> mixed(List<EntityType> usedTypes, Map<UUID, List<Recommendation>> ideasByType) {
        List<List<Recommendation>> byType = usedTypes.stream()
                .map(type -> ideasByType.getOrDefault(type.id(), List.of())).toList();
        List<Recommendation> kept = new ArrayList<>();
        int longest = byType.stream().mapToInt(List::size).max().orElse(0);
        for (int rank = 0; rank < longest; rank++) {
            for (List<Recommendation> ideas : byType) {
                if (rank < ideas.size() && kept.size() < KEPT) {
                    kept.add(ideas.get(rank));
                }
            }
        }
        return kept;
    }

    private List<Recommendation> verified(JsonNode proposed, List<EntityType> askedTypes, Set<String> ownedTitles,
                                          Set<String> likedTitles, Set<String> dislikedTitles) {
        Set<String> seen = new HashSet<>();
        List<Recommendation> kept = new ArrayList<>();
        // One proposal of each type first, then the second of each: the list mixes the categories.
        Map<String, Integer> rankInType = new java.util.HashMap<>();
        List<JsonNode> ordered = new ArrayList<>();
        proposed.forEach(ordered::add);
        Map<JsonNode, Integer> rank = new java.util.IdentityHashMap<>();
        for (JsonNode item : ordered) {
            rank.put(item, rankInType.merge(normalized(item.path("type").asString("")), 1, Integer::sum));
        }
        ordered.sort(Comparator.comparingInt(rank::get));
        for (JsonNode item : ordered) {
            if (kept.size() >= CONFIRMED) {
                break;
            }
            String title = item.path("titre").asString("").trim();
            String wanted = normalized(title);
            EntityType type = askedTypes.stream()
                    .filter(candidate -> normalized(candidate.label()).equals(normalized(item.path("type").asString(""))))
                    .findFirst().orElse(null);
            if (type == null || wanted.length() < 2 || ownedTitles.contains(wanted)
                    || !citesAWork(item.path("pourquoi").asString(""), likedTitles, dislikedTitles) || !seen.add(wanted)) {
                continue;
            }
            try {
                // With the works of the shared catalog: without them, a look-alike took the place of the real one.
                List<MetadataCandidate> found = search.search(type, title, true).stream()
                        .filter(candidate -> candidate.volume() == null)
                        .toList();
                // The exact title first, whatever its language; one with a subtitle only when no source has it exactly.
                Optional<MetadataCandidate> exact = found.stream()
                        .filter(candidate -> spellings(candidate.title(), candidate.attributes()).contains(wanted)).findFirst();
                exact.or(() -> found.stream().filter(candidate -> hasSubtitle(wanted, candidate.title())).findFirst())
                        .filter(candidate -> clues(candidate.title(), candidate.attributes()).stream().noneMatch(ownedTitles::contains))
                        .ifPresent(candidate -> kept.add(new Recommendation(exact.isPresent() ? title : candidate.title(), type.id(),
                                cover(type, candidate), clean(item.path("pourquoi").asString("")),
                                candidate.attributes() == null ? Map.of() : candidate.attributes(), null)));
            } catch (RuntimeException e) {
                // A silent source: this title cannot be confirmed, so it is not shown.
                log.warn("Could not confirm the recommendation '{}': {}", title, e.getMessage());
            }
        }
        return kept;
    }

    /** The cover of a candidate; some sources (board games) only give it on a second call. */
    private String cover(EntityType type, MetadataCandidate candidate) {
        if (candidate.imageUrl() != null || candidate.attributes() == null) {
            return candidate.imageUrl();
        }
        try {
            Object found = details.details(type, candidate.attributes()).get("coverImageUrl");
            return found instanceof String url && !url.isBlank() ? url : null;
        } catch (RuntimeException e) {
            return null;
        }
    }

    private static String label(EntityType type) {
        return type == null ? "Autre" : type.label();
    }

    /** Lower case, no accent, letters and digits only: what two spellings of a title share. */
    static String normalized(String text) {
        return Normalizer.normalize(text == null ? "" : text, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "").toLowerCase().replaceAll("[^a-z0-9]", "");
    }

    private static Set<String> spellings(String title, Map<String, Object> attributes) {
        return OwnedWorks.spellings(title, attributes).map(GuideService::normalized)
                .filter(spelling -> !spelling.isEmpty()).collect(Collectors.toSet());
    }

    /** What says that two works are the same: a title, or the number a source gives (malId, igdbId, bggId). */
    private static Set<String> clues(String title, Map<String, Object> attributes) {
        Set<String> clues = new HashSet<>(spellings(title, attributes));
        if (attributes != null) {
            attributes.forEach((key, value) -> {
                if (key.endsWith("Id") && value != null && !value.toString().isBlank()) {
                    clues.add(key + " " + value);
                }
            });
        }
        return clues;
    }

    /** "The Witcher 3: Wild Hunt" is "The Witcher 3"; "Kingdom Hearts" is not "Kingdom". */
    static boolean hasSubtitle(String wanted, String found) {
        return normalized(found.split("\\s*[:(–—]| - ", 2)[0]).equals(wanted);
    }

    /**
     * The reason names a liked work of the collection, as the prompt asks, and no
     * disliked one. A reason that names none ("Non applicable", a refusal, an empty
     * field) says nothing true to the person, so its idea is not shown.
     */
    static boolean citesAWork(String why, Set<String> likedTitles, Set<String> dislikedTitles) {
        String text = normalized(why);
        boolean cites = false;
        // The longest title first, then taken out: "Boruto: Naruto Next Generations" does not name Naruto.
        for (String title : Stream.concat(likedTitles.stream(), dislikedTitles.stream()).filter(title -> title.length() >= 3)
                .sorted(Comparator.comparingInt(String::length).reversed()).toList()) {
            if (text.contains(title)) {
                if (dislikedTitles.contains(title)) {
                    return false;
                }
                cites = true;
                text = text.replace(title, " ");
            }
        }
        return cites;
    }

    /** Plain text, one paragraph, bounded: what the screen shows as is. */
    static String clean(String text) {
        if (text == null) {
            return "";
        }
        String plain = text.replaceAll("[*_`#]", "").replaceAll("\\s+", " ").trim();
        return plain.length() > MAX_ANSWER ? plain.substring(0, MAX_ANSWER - 1).trim() + "…" : plain;
    }
}
