package com.iozycore.core.application.purchase;

import com.iozycore.core.application.work.WorkElementOwning;
import com.iozycore.core.application.NotFoundException;
import com.iozycore.core.application.TomeResolver;
import com.iozycore.core.application.work.WorkReadModel;
import com.iozycore.core.domain.catalog.Entity;
import com.iozycore.core.domain.catalog.EntityRepository;
import com.iozycore.core.domain.catalog.Variant;
import com.iozycore.core.domain.ownership.Ownership;
import com.iozycore.core.domain.ownership.OwnershipCondition;
import com.iozycore.core.domain.ownership.OwnershipRepository;
import com.iozycore.core.domain.purchase.CollectionSpending;
import com.iozycore.core.domain.purchase.ToBuyLine;
import com.iozycore.core.domain.purchase.ToBuyList;
import com.iozycore.core.domain.wishlist.WishlistEntry;
import com.iozycore.core.domain.wishlist.WishlistEntryRepository;
import com.iozycore.core.domain.work.DefaultWorkElements;
import com.iozycore.core.domain.work.WorkElement;
import com.iozycore.core.domain.work.WorkView;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.UUID;

/**
 * The "to buy" page (lot 216): what to buy, what the collection cost,
 * and "Je l'ai" on one element of a work, for every type.
 *
 * <h2>"Je l'ai" goes through the elements of the work</h2>
 * The line names a work and the key of one of its elements (lot 209). The
 * element says what to own: its catalog variant when it has one (a volume, a
 * game on a console, a variant of a custom type), the work as a whole (key
 * {@code work}), or a numbered gap nobody catalogued yet - that volume is
 * made to exist first, in the edition of its nearest catalogued neighbour,
 * as quick add does. The wish on that same object closes, like after any
 * acquisition.
 *
 * <h2>The collector's calendar</h2>
 * "Today" is read in the collector's time zone, as the
 * works read model does.
 */
@Service
@Transactional(readOnly = true)
public class PurchaseService {

    /** What one "Je l'ai" did - enough for the client to undo it. */
    public record Acquired(UUID ownershipId, UUID entityId, UUID variantId, boolean wishRemoved) {
    }

    private final WorkReadModel works;
    private final EntityRepository entityRepository;
    private final OwnershipRepository ownershipRepository;
    private final WishlistEntryRepository wishlistEntryRepository;
    private final TomeResolver tomeResolver;
    private final WorkElementOwning owning;
    private final ApplicationEventPublisher eventPublisher;
    private final Clock clock;

    @Autowired
    public PurchaseService(WorkReadModel works, EntityRepository entityRepository,
                           OwnershipRepository ownershipRepository, WishlistEntryRepository wishlistEntryRepository,
                           TomeResolver tomeResolver, WorkElementOwning owning,
                           ApplicationEventPublisher eventPublisher,
                           @Value("${iozycore.collector-time-zone:Europe/Paris}") String collectorTimeZone) {
        this(works, entityRepository, ownershipRepository, wishlistEntryRepository, tomeResolver, owning,
                eventPublisher, Clock.system(ZoneId.of(collectorTimeZone)));
    }

    PurchaseService(WorkReadModel works, EntityRepository entityRepository, OwnershipRepository ownershipRepository,
                    WishlistEntryRepository wishlistEntryRepository,
                    TomeResolver tomeResolver, WorkElementOwning owning,
                    ApplicationEventPublisher eventPublisher, Clock clock) {
        this.works = works;
        this.entityRepository = entityRepository;
        this.ownershipRepository = ownershipRepository;
        this.wishlistEntryRepository = wishlistEntryRepository;
        this.tomeResolver = tomeResolver;
        this.owning = owning;
        this.eventPublisher = eventPublisher;
        this.clock = clock;
    }

    /** See {@link ToBuyList}. */
    public List<ToBuyLine> toBuy() {
        return ToBuyList.of(works.works(), LocalDate.now(clock));
    }

    /** See {@link CollectionSpending}: the copies owned today. */
    public CollectionSpending collection() {
        return CollectionSpending.of(ownershipRepository.findAll());
    }

    /**
     * "Je l'ai" on one element of a work: one copy, new, bought today, no price.
     *
     * @throws NotFoundException        the work or the element does not exist
     * @throws IllegalArgumentException no work or element named
     * @throws IllegalStateException    the element is already owned
     */
    @Transactional
    public Acquired acquire(UUID entityId, String elementKey) {
        if (entityId == null || elementKey == null || elementKey.isBlank()) {
            throw new IllegalArgumentException("Il faut dire quelle œuvre et quel élément tu as");
        }
        WorkView view = works.work(entityId);
        WorkElement element = view.elements().stream()
                .map(WorkView.CountedElement::element)
                .filter(e -> e.key().equals(elementKey))
                .findFirst()
                .orElseThrow(() -> new NotFoundException("Élément introuvable dans cette œuvre."));
        if (element.state() == WorkElement.State.OWNED) {
            throw new IllegalStateException("Tu as déjà « " + element.label() + " »");
        }
        Entity entity = entityRepository.findById(entityId)
                .orElseThrow(() -> new NotFoundException("Œuvre introuvable."));

        UUID variantId = element.variantId();
        boolean wholeWork = DefaultWorkElements.WHOLE_WORK_KEY.equals(element.key());
        if (variantId == null && !wholeWork && element.number() == null) {
            // An expansion known by its source only: its universe knows how to make it exist.
            return acquireFromSource(entityId, elementKey);
        }
        if (variantId == null && !wholeWork) {
            String edition = editionNear(entity, view, element.number());
            variantId = tomeResolver.resoudreEtSauver(entity, element.number(), edition).variant().id();
        }

        Ownership ownership = Ownership.acquire(entityId, variantId, OwnershipCondition.NEW,
                LocalDate.now(clock), null);
        Ownership saved = ownershipRepository.save(ownership);
        Optional<WishlistEntry> wish = variantId != null
                ? wishlistEntryRepository.findByVariantId(variantId)
                : wishlistEntryRepository.findAllByEntityId(entityId).stream()
                        .filter(entry -> entry.variantId().isEmpty())
                        .findFirst();
        wish.ifPresent(entry -> wishlistEntryRepository.deleteById(entry.id()));
        ownership.pullDomainEvents().forEach(eventPublisher::publishEvent);
        return new Acquired(saved.id(), entityId, variantId, wish.isPresent());
    }

    private Acquired acquireFromSource(UUID entityId, String elementKey) {
        Set<UUID> before = ownershipRepository.findAll().stream().map(Ownership::id).collect(Collectors.toSet());
        owning.own(entityId, elementKey, null);
        Ownership created = ownershipRepository.findAll().stream().filter(o -> !before.contains(o.id())).findFirst()
                .orElseThrow(() -> new IllegalStateException("Tu as déjà cet élément"));
        return new Acquired(created.id(), created.entityId(), created.variantId().orElse(null), false);
    }

    /**
     * The edition of the catalogued volume closest in number: the elements of a
     * series all come from one edition, so a gap belongs to the same one.
     * {@code null} when no neighbour is catalogued (quick add does the same).
     */
    private static String editionNear(Entity entity, WorkView view, int number) {
        return view.elements().stream()
                .map(WorkView.CountedElement::element)
                .filter(e -> e.variantId() != null && e.number() != null)
                .min(Comparator.comparingInt(e -> Math.abs(e.number() - number)))
                .flatMap(e -> entity.variants().stream().filter(v -> v.id().equals(e.variantId())).findFirst())
                .map(Variant::attributes)
                .map(attributes -> attributes.get("edition"))
                .filter(String.class::isInstance)
                .map(String.class::cast)
                .filter(edition -> !edition.isBlank())
                .orElse(null);
    }
}
