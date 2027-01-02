package com.iozycore.manga.metadata;

import com.iozycore.core.domain.shared.TexteRecherche;

import java.util.Map;
import java.util.regex.Pattern;

/**
 * A precise volume of a real French edition of a series (e.g. "Tome 5"
 * of the "Kana" edition), with its own cover - distinct from
 * {@link MetadataCandidate} which describes the SERIES as a whole (one
 * candidate per work, not one per volume). Result of
 * {@link VolumeSearchProvider#searchVolumes}, used to offer a
 * visual selection of owned volumes (Mangacollec style) instead of
 * typing a volume number blindly.
 *
 * @param edition      detected edition name (e.g. "Kana", "Édition
 *                     originale") - never empty, falls back to the raw publisher
 *                     if no collection name could be isolated.
 * @param volumeNumber volume number, as extracted from the title of the source entry.
 * @param imageUrl     cover of THIS precise volume (can differ from volume to
 *                     volume), or null if the source gives none.
 * @param title        raw title of the source entry, kept for possible
 *                     debugging - never shown as it is.
 * @param isbn         ISBN of THIS volume, digits only, or null - it is what
 *                     tells apart two editions of the same publisher with the
 *                     same volume number (see
 *                     {@code TomeSearchService.separerLesEditionsHomonymes}).
 * @param annee        publication year, or null - used to NAME an edition
 *                     separated this way, never to decide the separation.
 * @param releaseDate  the release date as the source knows it, in
 *                     partial ISO: "2026-10-14", "2026-10" or "2026" -
 *                     or null. This is what the release calendar reads
 *                     (batch 146), which only takes the day and month from it: a
 *                     year alone is not a calendar date. Google
 *                     Books gives the day (pre-orders included), the BnF and
 *                     Open Library the year alone.
 */
public record VolumeCandidate(String edition, int volumeNumber, String imageUrl, String title,
                               String isbn, Integer annee, String releaseDate) {

    /**
     * The two edition identification fields are optional: this
     * constructor leaves untouched the callers (and the tests) that have
     * none - same method as {@code PurchaseAnalysisEngine.ItemContext} in
     * Batch Phase 2, to add a field to a record without touching its
     * dozens of call sites.
     */
    public VolumeCandidate(String edition, int volumeNumber, String imageUrl, String title) {
        this(edition, volumeNumber, imageUrl, title, null, null, null);
    }

    /** Without a release date - the call sites from before the release calendar (batch 146). */
    public VolumeCandidate(String edition, int volumeNumber, String imageUrl, String title, String isbn, Integer annee) {
        this(edition, volumeNumber, imageUrl, title, isbn, annee, null);
    }

    /**
     * The most precise date of the two - "2026-10-14" wins over
     * "2026-10", which wins over "2026"; at equal precision, the first one.
     * This is how a volume seen by the BnF (year alone) and by Google Books
     * (day) keeps the day, whichever provider came first.
     */
    public static String mostPreciseReleaseDate(String first, String second) {
        if (first == null) {
            return second;
        }
        if (second == null) {
            return first;
        }
        return second.length() > first.length() ? second : first;
    }

    /** The digits of the ISBN, without hyphens or spaces - null if absent or empty. */
    public String isbnNormalise() {
        if (isbn == null) {
            return null;
        }
        String chiffres = isbn.replaceAll("[^0-9Xx]", "");
        return chiffres.isBlank() ? null : chiffres.toUpperCase();
    }

    /**
     * The identity of a volume in a series: (edition, number), ignoring case
     * and spaces. A series has a volume 1 PER edition - the number alone
     * identifies nothing.
     *
     * <p>Static and taking its two parts separately because the two
     * callers do not start from the same object: {@link TomeSearchService}
     * removes duplicate candidates, {@code MetadataController} compares a Variant
     * already cataloged to these candidates to say "already owned". Each one
     * had its own copy.
     */
    public static String key(String edition, int volumeNumber) {
        // Accents and punctuation folded too (Batch 125): the BnF writes
        // "Kazé", Google Books "KAZE", and that was two editions.
        return editionKey(edition) + "|" + volumeNumber;
    }

    /**
     * A publisher that changed its name stays the same publisher (Batch 127). Kazé
     * became Crunchyroll in 2022: the BnF says "Kazé" on volumes 1 to
     * 11 of "Chainsaw Man" and Google Books "Crunchyroll" on the
     * following ones, and the screen made two editions of them. Mangacollec - the
     * user's reference - writes them "Kazé / Crunchyroll", as a single
     * one; we adopt its label. Normalized key (see TexteRecherche)
     * to displayed label.
     */
    private static final Map<String, String> RENAMED_PUBLISHERS = Map.ofEntries(
            Map.entry("kaze", "Kazé / Crunchyroll"),
            Map.entry("kaze manga", "Kazé / Crunchyroll"),
            Map.entry("crunchyroll", "Kazé / Crunchyroll"),
            // One run under three names of the same house: 20th Century Boys, volumes 1 to 22.
            Map.entry("panini", "Panini Manga"),
            Map.entry("panini france", "Panini Manga"),
            Map.entry("panini comics", "Panini Manga"),
            Map.entry("generation comics panini france", "Panini Manga"),
            Map.entry("panini france generation comics", "Panini Manga"),
            Map.entry("delcourt akata", "Delcourt"),
            Map.entry("groupe delcourt", "Delcourt"),
            // The company behind Meian: same ISBN blocks, "Grand Blue" goes from one to the other and back.
            Map.entry("idp home video music", "Meian"),
            Map.entry("noeve", "Noeve grafx"),
            Map.entry("edition noeve", "Noeve grafx"),
            Map.entry("soleil manga", "Soleil"),
            // The first Naruto (1999-2004) are filed under the name of the parent
            // company of the time; mangacollec only knows Kana (measured on
            // 2026-09-05: ten volumes apart, 11 to 22).
            Map.entry("dargaud benelux", "Kana"),
            Map.entry("dargaud benelux kana", "Kana"),
            Map.entry("dargaud lombard kana", "Kana"),
            Map.entry("taifu", "Taifu Comics"),
            // Sakka is the manga collection of Casterman.
            Map.entry("sakka", "Casterman"),
            // The town, where the record has no publisher: the ISBN tells which one it is.
            Map.entry("paris", "Édition inconnue"),
            // A typo of the catalog, on a volume of One Piece.
            Map.entry("edition orinale", "Édition Originale"),
            // The Black Edition of Death Note: the BnF writes "Dark édition" on volumes 4 and 5.
            Map.entry("dark edition", "Black Édition"));

    /** What a cataloguer adds after a publisher: "Kazé [éd., distrib.]". */
    private static final Pattern CATALOGUER_NOTE = Pattern.compile("(?<=\\S)\\s*\\[[^\\]]*]");
    private static final Pattern SHORT_EDITION_WORD = Pattern.compile("(?iu)(?<!\\p{L})[ée]d\\.");

    /** The label to show: the name a renamed publisher has now, and "éd." written in full. */
    public static String editionLabel(String edition) {
        if (edition == null) {
            return null;
        }
        String written = SHORT_EDITION_WORD.matcher(CATALOGUER_NOTE.matcher(edition).replaceAll("")).replaceAll("Édition");
        return RENAMED_PUBLISHERS.getOrDefault(TexteRecherche.normaliser(written), written);
    }

    /**
     * The name of an edition as a key: "Pika Édition" and "Pika éd." are "Pika", the word itself tells
     * nothing apart; "Crunchyroll" is "Kazé / Crunchyroll", whoever wrote it.
     */
    public static String editionKey(String edition) {
        String name = TexteRecherche.normaliser(editionLabel(edition)).replace("deluxe", "de luxe");
        String withoutTheWord = name.replaceAll("\\beditions?\\b", " ").replaceAll("\\s+", " ").trim();
        return withoutTheWord.isEmpty() ? name : withoutTheWord;
    }

    private static final Pattern FOR_SOME_VOLUMES = Pattern.compile("\\b(collector|limitee?|speciale?|anniversaire)\\b");

    /**
     * An edition that comes out for a few volumes only (a collector volume 1, 41 and 43): its highest
     * number is not a total, and its gaps are not missing volumes.
     */
    public static boolean isForSomeVolumes(String edition) {
        return FOR_SOME_VOLUMES.matcher(TexteRecherche.normaliser(edition)).find();
    }

    /** The words that name an edition of its own, on a record: see BnfVolumeSearchProvider. */
    public static final Pattern NAMED_EDITION = Pattern.compile(
            "(?iu)\\b(?:[ée]ditions?|[ée]d\\.|deluxe|luxe|perfect|double|collector|int[ée]grale|kanzenban|ultimate"
            + "|full ?colou?r|couleur|nouvelle|coffret|r[ée][ée]dition|grand format|poche|kiosque|black|star|prestige"
            + "|anniversaire|jubil[ée]|originale?|first|premium|compl[eè]te|omnibus|variant|jaquette|hokage|log|kai|^arc)\\b");

    /** "Perfect Édition" or "L'intégrale", not "Pika Édition", which is only the publisher. */
    public static boolean isNamedEdition(String edition) {
        return NAMED_EDITION.matcher(editionKey(edition)).find();
    }

    public String key() {
        return key(edition, volumeNumber);
    }
}
