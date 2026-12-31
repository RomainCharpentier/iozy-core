package com.iozycore.integration;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.node.ArrayNode;
import tools.jackson.databind.node.ObjectNode;
import com.iozycore.core.application.admin.DonneesParProprietaire;
import com.iozycore.core.application.auth.AppUserDetailsService;
import com.iozycore.core.application.share.AvatarImage;
import com.iozycore.core.domain.catalog.Entity;
import com.iozycore.core.domain.catalog.EntityRepository;
import com.iozycore.core.domain.catalog.EntityTypeFixtures;
import com.iozycore.core.domain.catalog.EntityTypeRepository;
import com.iozycore.core.domain.catalog.Relationship;
import com.iozycore.core.domain.catalog.RelationshipRepository;
import com.iozycore.core.domain.catalog.Variant;
import com.iozycore.core.domain.experience.Experience;
import com.iozycore.core.domain.experience.ExperienceRepository;
import com.iozycore.core.domain.follow.FollowedWork;
import com.iozycore.core.domain.follow.FollowedWorkRepository;
import com.iozycore.core.domain.ownership.Ownership;
import com.iozycore.core.domain.ownership.OwnershipCondition;
import com.iozycore.core.domain.ownership.OwnershipRepository;
import com.iozycore.core.domain.ownership.OwnershipStatus;
import com.iozycore.core.domain.share.AccountAvatar;
import com.iozycore.core.domain.share.FavoriteWorks;
import com.iozycore.core.domain.share.ProfileVisibility;
import com.iozycore.core.domain.tierlist.EntityRank;
import com.iozycore.core.domain.tierlist.EntityRankRepository;
import com.iozycore.core.domain.tierlist.Rank;
import com.iozycore.core.domain.tierlist.TierList;
import com.iozycore.core.domain.tierlist.TierListItem;
import com.iozycore.core.domain.tierlist.TierListItemRepository;
import com.iozycore.core.domain.tierlist.TierListRepository;
import com.iozycore.core.domain.user.AccountPreferences;
import com.iozycore.core.domain.user.AccountPreferencesRepository;
import com.iozycore.core.domain.wishlist.WishlistEntry;
import com.iozycore.core.domain.wishlist.WishlistEntryRepository;
import com.iozycore.core.domain.work.CollectorStatus;
import com.iozycore.core.domain.work.WorkCollectorStatus;
import com.iozycore.core.domain.work.WorkCollectorStatusRepository;
import com.iozycore.core.domain.work.WorkElementExclusion;
import com.iozycore.core.domain.work.WorkElementExclusionRepository;
import com.iozycore.core.domain.work.WorkRemarks;
import com.iozycore.core.export.ExportDocument;
import com.iozycore.core.export.ExportService;
import com.iozycore.core.export.ImportService;
import com.iozycore.core.listing.ListingPlatform;
import com.iozycore.manga.domain.EditionTier;
import com.iozycore.manga.domain.MangaEdition;
import com.iozycore.manga.domain.MangaEditionRepository;
import com.iozycore.manga.domain.TotalSource;
import com.iozycore.manga.domain.deals.Condition;
import com.iozycore.manga.domain.deals.MarketPriceObservation;
import com.iozycore.manga.domain.deals.MarketPriceObservationRepository;
import com.iozycore.manga.domain.deals.VolumeRange;
import com.iozycore.manga.domain.followededition.FollowedEdition;
import com.iozycore.manga.domain.followededition.FollowedEditionRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.EnumSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Export, empty the account, import, compare (A-13): nothing that belongs to the
 * account is lost, and a file gives no right that the API refuses.
 * Outside a transaction, like {@link AccountPreferencesIsolationTest}: each call is its own request.
 */
@Transactional(propagation = Propagation.NOT_SUPPORTED)
class ExportRoundTripTest extends PostgresIntegrationTest {

    @Autowired private ExportService exportService;
    @Autowired private ImportService importService;
    @Autowired private DonneesParProprietaire accountData;
    @Autowired private EntityRepository works;
    @Autowired private EntityTypeRepository types;
    @Autowired private RelationshipRepository relationships;
    @Autowired private OwnershipRepository ownerships;
    @Autowired private ExperienceRepository experiences;
    @Autowired private WishlistEntryRepository wishes;
    @Autowired private FollowedWorkRepository followedWorks;
    @Autowired private EntityRankRepository ranks;
    @Autowired private TierListRepository tierLists;
    @Autowired private TierListItemRepository tierListItems;
    @Autowired private FavoriteWorks favorites;
    @Autowired private ProfileVisibility visibility;
    @Autowired private WorkCollectorStatusRepository statuses;
    @Autowired private WorkElementExclusionRepository exclusions;
    @Autowired private WorkRemarks remarks;
    @Autowired private AccountPreferencesRepository preferences;
    @Autowired private AccountAvatar avatars;
    @Autowired private MangaEditionRepository editions;
    @Autowired private MarketPriceObservationRepository prices;
    @Autowired private FollowedEditionRepository followedEditions;
    @Autowired private JdbcTemplate jdbc;
    @Autowired private ObjectMapper json;

    private final UUID alice = UUID.randomUUID();
    private final String mark = " " + UUID.randomUUID();

    @BeforeEach
    void signIn() {
        SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken(
                new AppUserDetailsService.Principal(alice, alice + "@example.com", "{noop}x", "Compte", false),
                null, List.of()));
    }

    @AfterEach
    void cleanUp() {
        accountData.effacerToutCeQuiAppartientA(alice);
        emptyTheCatalog();
        SecurityContextHolder.clearContext();
    }

    /** Only the rows of this test: they all carry its mark. */
    private void emptyTheCatalog() {
        jdbc.update("DELETE FROM relationship WHERE source_entity_id IN (SELECT id FROM entity WHERE title LIKE ?)", "%" + mark);
        works.search(mark.trim(), null, null).forEach(w -> works.deleteById(w.id()));
        jdbc.update("DELETE FROM manga_edition WHERE series_title LIKE ?", "%" + mark);
    }

    private Entity work(String title) {
        return works.save(Entity.create(EntityTypeFixtures.MANGA.id(), title + mark));
    }

    private void fillTheAccount() throws Exception {
        MangaEdition edition = editions.save(MangaEdition.create("Vinland" + mark, "Kurokawa", EditionTier.STANDARD,
                "Kurokawa", 27, new BigDecimal("7.65"), false, false, null));
        Entity owned = Entity.create(EntityTypeFixtures.MANGA.id(), "Vinland" + mark);
        Variant volume = owned.addVariant("Tome 1", Map.of("volumeNumber", 1));
        owned.linkVariantToEdition(volume.id(), edition.id());
        owned = works.save(owned);
        Entity wished = work("Wished");
        relationships.save(new Relationship(UUID.randomUUID(), owned.id(), wished.id(), "SAME_AUTHOR"));

        ownerships.save(Ownership.reconstitute(UUID.randomUUID(), owned.id(), volume.id(), null, OwnershipCondition.NEW,
                OwnershipStatus.SOLD, LocalDate.of(2024, 1, 2), "Note", new BigDecimal("6.90"),
                Instant.parse("2024-02-03T10:00:00Z")));
        experiences.save(Experience.record_(owned.id(), volume.id(), "READ", LocalDate.of(2024, 3, 4), 9, "Bien"));
        wishes.save(WishlistEntry.add(wished.id(), LocalDate.of(2024, 5, 6)));
        followedWorks.save(FollowedWork.follow(work("Followed").id(), LocalDate.of(2024, 5, 7)));
        ranks.save(EntityRank.assign(work("Ranked").id(), Rank.A));
        TierList list = tierLists.save(TierList.create("Liste" + mark, null, EnumSet.of(Rank.S, Rank.A), "Desc"));
        TierListItem item = TierListItem.add(list.id(), work("Listed").id());
        item.setRank(Rank.S);
        tierListItems.save(item);
        favorites.add(alice, work("Favorite").id());
        statuses.save(WorkCollectorStatus.create(work("Paused").id(), CollectorStatus.PAUSED,
                Instant.parse("2024-06-07T10:00:00Z")));
        exclusions.save(new WorkElementExclusion(work("Excluded").id(), "volume-12", "Tome 12"));
        remarks.save(alice, work("Remarked").id(), "Offert par Paul");
        followedEditions.save(FollowedEdition.reconstitute(UUID.randomUUID(), owned.id(), null, "Kurokawa",
                LocalDate.of(2024, 7, 8)));
        prices.save(MarketPriceObservation.record_(edition.id(), new VolumeRange(1, 3), new BigDecimal("21.00"),
                ListingPlatform.LEBONCOIN, Condition.GOOD, LocalDate.of(2024, 8, 9), "brocante"));
        preferences.save(new AccountPreferences(AccountPreferences.Accent.TERRACOTTA, AccountPreferences.Appearance.DARK,
                AccountPreferences.decodeComposition("ROMAJI,FRENCH,-ENGLISH"),
                new AccountPreferences.BlindtestSound(true, 40), AccountPreferences.Motion.REDUCED, null, null));
        visibility.setPublic(alice, false);
        ByteArrayOutputStream png = new ByteArrayOutputStream();
        ImageIO.write(new BufferedImage(20, 20, BufferedImage.TYPE_INT_RGB), "png", png);
        avatars.save(alice, AvatarImage.square(png.toByteArray()), Instant.now());
    }

    /** The file as the browser sends it back: through JSON, not the same Java object. */
    private ExportDocument download() throws Exception {
        return json.readValue(json.writeValueAsBytes(exportService.buildExportDocument()), ExportDocument.class);
    }

    @Test
    void export_empty_import_gives_back_the_same_account() throws Exception {
        Entity stranger = work("Untouched");
        fillTheAccount();
        ExportDocument before = download();
        assertThat(before.entities()).extracting(ExportDocument.EntityExport::title)
                .doesNotContain(stranger.title()).allMatch(title -> title.endsWith(mark)).hasSize(9);
        assertThat(before.editions()).hasSize(1);

        accountData.effacerToutCeQuiAppartientA(alice);
        emptyTheCatalog();
        assertThat(exportService.buildExportDocument().entities()).isEmpty();
        importService.appliquer(before, true);

        ExportDocument after = download();
        assertThat(comparable(after)).isEqualTo(comparable(before));
        assertThat(after.avatar()).isNotEmpty();

        // A second import of the same file adds nothing.
        importService.appliquer(before, true);
        assertThat(comparable(download())).isEqualTo(comparable(before));
    }

    /** Read as typed by hand, a total found by a source would never be read again. */
    @Test
    void a_total_found_by_a_source_is_not_given_back_as_typed_by_hand() throws Exception {
        fillTheAccount();
        editions.save(editions.findBySeriesAndEdition("Vinland" + mark, "Kurokawa").orElseThrow()
                .withProviderTotal(27, true, Instant.now()));
        ExportDocument file = download();
        accountData.effacerToutCeQuiAppartientA(alice);
        emptyTheCatalog();

        importService.appliquer(file, true);

        assertThat(editions.findBySeriesAndEdition("Vinland" + mark, "Kurokawa").orElseThrow()).satisfies(e -> {
            assertThat(e.totalSource()).isEqualTo(TotalSource.PROVIDER);
            assertThat(e.frenchRunFinished()).isTrue();
        });
    }

    /** The key of a volume without a number holds its id, and an import gives it a new one. */
    @Test
    void an_excluded_volume_without_a_number_stays_excluded() throws Exception {
        Entity work = Entity.create(EntityTypeFixtures.MANGA.id(), "Artbook" + mark);
        Variant book = work.addVariant("Artbook", Map.of());
        works.save(work);
        exclusions.save(new WorkElementExclusion(work.id(), "variant-" + book.id(), "Artbook"));
        ExportDocument file = download();
        accountData.effacerToutCeQuiAppartientA(alice);
        emptyTheCatalog();

        importService.appliquer(file, true);

        Entity restored = works.findByTypeAndTitle(EntityTypeFixtures.MANGA.id(), "Artbook" + mark).orElseThrow();
        assertThat(exclusions.findByEntityId(restored.id())).extracting(WorkElementExclusion::elementKey)
                .containsExactly("variant-" + restored.variants().get(0).id());
    }

    @Test
    void a_file_gives_no_right_over_the_shared_catalog() throws Exception {
        Entity shared = Entity.create(EntityTypeFixtures.MANGA.id(), "Shared" + mark);
        shared.mergeAttributes(Map.of("mangaka", "Right"));
        works.save(shared);
        String code = "T" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        ExportDocument file = json.readValue(("""
                {"entityTypes":[{"code":"%1$s","label":"%1$s","allowedExperienceTypes":["READ"],"customFieldKeys":[]}],
                 "entities":[{"id":"%2$s","entityTypeCode":"%1$s","title":"Mine%4$s"},
                             {"id":"%3$s","entityTypeCode":"MANGA","title":"Shared%4$s","attributes":{"mangaka":"Wrong"}}],
                 "editions":[{"id":"%2$s","entityId":"%3$s","seriesTitle":"Shared%4$s","editionName":"Kana"}],
                 "followedWorks":[{"entityId":"%3$s","followedAt":"2024-01-01"}]}
                """).formatted(code, UUID.randomUUID(), UUID.randomUUID(), mark), ExportDocument.class);

        importService.appliquer(file, false);

        assertThat(types.findByCode(code)).isEmpty();
        assertThat(editions.findBySeriesAndEdition("Shared" + mark, "Kana")).isEmpty();
        assertThat(works.search(mark.trim(), null, null)).singleElement()
                .satisfies(w -> assertThat(w.attributes()).containsEntry("mangaka", "Right"));
        // An older file, without the newer sections, still gives back what it holds.
        assertThat(followedWorks.findByEntityId(shared.id())).isPresent();
    }

    /** A file made when a renamed work still left its old title on its edition. */
    @Test
    void nothing_imported_goes_to_the_edition_of_another_work_by_its_title() throws Exception {
        Entity other = work("Old title");
        MangaEdition theirs = editions.save(MangaEdition.create(other.id(), other.title(), "Kana", EditionTier.STANDARD, null, 8, null, false, false, null));
        UUID renamed = UUID.randomUUID();
        UUID edition = UUID.randomUUID();
        ExportDocument file = json.readValue("""
                {"entities":[{"id":"%1$s","entityTypeCode":"MANGA","title":"New title%3$s",
                              "variants":[{"id":"%2$s","label":"Tome 1","attributes":{"volumeNumber":1,"edition":"Kana"},"mangaEditionId":"%2$s"}]}],
                 "editions":[{"id":"%2$s","entityId":"%1$s","seriesTitle":"Old title%3$s","editionName":"Kana"}],
                 "marketObservations":[{"mangaEditionId":"%2$s","observedPrice":21.00,"platform":"VINTED","observedCondition":"GOOD","observedAt":"2026-01-01"}]}
                """.formatted(renamed, edition, mark), ExportDocument.class);

        importService.appliquer(file, false);

        assertThat(works.findByTypeAndTitle(EntityTypeFixtures.MANGA.id(), "New title" + mark).orElseThrow().variants())
                .singleElement().satisfies(v -> assertThat(v.mangaEditionId()).isNotEqualTo(theirs.id()));
        assertThat(prices.findByEditionId(theirs.id())).isEmpty();
        editions.deleteById(theirs.id());
    }

    @Test
    void an_import_keeps_what_the_account_already_chose() throws Exception {
        fillTheAccount();
        ExportDocument file = download();
        Entity paused = works.findByTypeAndTitle(EntityTypeFixtures.MANGA.id(), "Paused" + mark).orElseThrow();
        statuses.save(statuses.findByEntityId(paused.id()).orElseThrow().changeTo(CollectorStatus.DROPPED, Instant.now()));
        preferences.save(new AccountPreferences(AccountPreferences.Accent.AUTO, null, null, null, null, null, null));

        importService.appliquer(file, false);

        assertThat(statuses.findByEntityId(paused.id()).orElseThrow().status()).isEqualTo(CollectorStatus.DROPPED);
        assertThat(preferences.find().accent()).isEqualTo(AccountPreferences.Accent.AUTO);
        assertThat(preferences.find().appearance()).isEqualTo(AccountPreferences.Appearance.DARK);
    }

    /** A file made before the remarks were private holds them among the attributes, like today's files. */
    @Test
    void a_remark_goes_back_to_the_account_never_to_the_shared_work() throws Exception {
        Entity work = work("Remarked");
        remarks.save(alice, work.id(), "Offert par Paul");
        ExportDocument file = download();
        assertThat(file.entities()).singleElement()
                .satisfies(e -> assertThat(e.attributes()).containsEntry("note", "Offert par Paul"));
        remarks.save(alice, work.id(), "");

        importService.appliquer(file, false);
        assertThat(remarks.find(alice, work.id())).contains("Offert par Paul");

        remarks.save(alice, work.id(), "Plus récent");
        importService.appliquer(file, false);
        assertThat(remarks.find(alice, work.id())).contains("Plus récent");

        emptyTheCatalog();
        importService.appliquer(file, false);
        Entity restored = works.findByTypeAndTitle(EntityTypeFixtures.MANGA.id(), "Remarked" + mark).orElseThrow();
        assertThat(restored.attributes()).doesNotContainKey("note");
        assertThat(remarks.find(alice, restored.id())).contains("Offert par Paul");
    }

    /** Promos of a board game often share one name: each keeps its copy. */
    @Test
    void two_expansions_of_the_same_name_keep_each_their_copy() throws Exception {
        Entity game = Entity.create(EntityTypeFixtures.BOARD_GAME.id(), "Catan" + mark);
        Variant first = game.addVariant("Promo", Map.of("bggId", "1"));
        Variant second = game.addVariant("Promo", Map.of("bggId", "2"));
        Variant byHand = game.addVariant("Promo", Map.of());
        works.save(game);
        for (Variant promo : List.of(first, second, byHand)) {
            ownerships.save(Ownership.acquire(game.id(), promo.id(), OwnershipCondition.NEW, LocalDate.of(2024, 1, 2), null));
        }
        ExportDocument file = download();
        ownerships.findAll().forEach(o -> ownerships.deleteById(o.id()));

        importService.appliquer(file, false);

        assertThat(ownerships.findAll()).extracting(o -> o.variantId().orElseThrow())
                .containsExactlyInAnyOrder(first.id(), second.id(), byHand.id());
        assertThat(works.findById(game.id()).orElseThrow().variants()).hasSize(3);
    }

    @Test
    void a_line_without_a_provider_id_never_takes_the_place_of_one_that_has_it() throws Exception {
        Entity game = Entity.create(EntityTypeFixtures.BOARD_GAME.id(), "Catan" + mark);
        Variant known = game.addVariant("Promo", Map.of("bggId", "1"));
        Variant byHand = game.addVariant("Promo", Map.of());
        works.save(game);
        ownerships.save(Ownership.acquire(game.id(), known.id(), OwnershipCondition.NEW, LocalDate.of(2024, 1, 2), null));
        ExportDocument file = download();
        file.entities().get(0).variants().sort(Comparator.comparing(v -> v.attributes().containsKey("bggId")));
        ownerships.findAll().forEach(o -> ownerships.deleteById(o.id()));
        Entity stored = works.findById(game.id()).orElseThrow();
        stored.removeVariant(byHand.id());
        works.save(stored);

        importService.appliquer(file, false);

        assertThat(ownerships.findAll()).extracting(o -> o.variantId().orElseThrow()).containsExactly(known.id());
        assertThat(works.findById(game.id()).orElseThrow().variants())
                .filteredOn(v -> "1".equals(v.attributes().get("bggId"))).hasSize(1);
    }

    /** Without the ids (an import makes new ones), the date of the file and the photo (encoded again), in a fixed order. */
    private JsonNode comparable(ExportDocument document) {
        ObjectNode tree = json.valueToTree(document);
        tree.remove(List.of("generatedAt", "avatar"));
        return normalized(tree);
    }

    private JsonNode normalized(JsonNode node) {
        if (node instanceof ObjectNode object) {
            object.remove(Set.of("id", "entityId", "variantId", "mangaEditionId", "sourceEntityId", "targetEntityId"));
            object.propertyNames().forEach(name -> normalized(object.get(name)));
        } else if (node instanceof ArrayNode array) {
            List<JsonNode> items = new ArrayList<>();
            array.forEach(item -> items.add(normalized(item)));
            items.sort(Comparator.comparing(JsonNode::toString));
            array.removeAll().addAll(items);
        }
        return node;
    }
}
