import type {
  EditionProgressDto,
  OwnershipResponse,
  WorkDto,
  WorkElementDto,
  WorkNextReleaseDto,
} from '@/common/types/api'
import { libelleJour, libelleMois, parseReleaseDate } from '@/common/lib/releaseDate'
import { formaterEuros } from '@/common/lib/formats'

/**
 * What the entity page reads from a work (lot 213), whatever its type.
 *
 * <h2>No universe named here</h2>
 * A custom type must get the same page as a manga. So nothing below asks for a
 * type code: the gestures follow what the data says it can do (an element the
 * source can own (lot 211), a work counted in numbered editions), and the shape
 * follows what the type declares (see declaredAspectClassName).
 */

/** The key the core gives a work owned as a single piece (DefaultWorkElements.WHOLE_WORK_KEY). */
export const CLE_OEUVRE_ENTIERE = 'work'

/**
 * What a click on an element not owned does.
 * - `numero`: the work is counted in numbered editions, so the element is
 *   added by its number, the path every volume took so far (quick-add);
 * - `element`: the source says the element can be owned in one click
 *   (POST /works/{id}/elements/{key}/own);
 * - `oeuvre`: the element is the work itself, added whole;
 * - null: nothing on this server can own it in one click. It stays drawn,
 *   without a gesture that would fail.
 */
export type GesteJeLAi = 'numero' | 'element' | 'oeuvre' | null

export function gesteJeLAi(element: WorkElementDto, compteParEditions: boolean): GesteJeLAi {
  if (element.state === 'OWNED') return null
  // Lot 211's route owns what is missing, never what is still to come.
  if (possedableEnUnClic(element)) return 'element'
  if (element.key === CLE_OEUVRE_ENTIERE) return 'oeuvre'
  if (compteParEditions && element.number !== null) return 'numero'
  return null
}

/**
 * What lot 211's route (POST /works/{id}/elements/{key}/own) can own: a missing
 * or wished element backed by a catalog variant, or one its source brings (an expansion, a
 * game of the licence: no number). A numbered gap with no volume in the catalog
 * gets a 409 there - the add field knows its edition - so it goes by its number.
 * The work itself has its own path (it may ask for a console first).
 */
export function possedableEnUnClic(element: WorkElementDto): boolean {
  if ((element.state !== 'MISSING' && element.state !== 'WANTED') || element.key === CLE_OEUVRE_ENTIERE) return false
  return element.variantId !== null || element.number === null
}

/**
 * The line under the count: how many are missing, "Complet", or nothing.
 * The same sentence whatever the status (owner, 2026-12-10): the answer picked
 * under "Je complète cette série ?" says the status, the text does not.
 */
export function phraseDesManques(work: WorkDto, ecartes: ReadonlySet<string> = new Set()): string {
  // The server counts no gap once paused or stopped: count the drawn ones then,
  // minus those set aside with "Pas ce tome" (GET /works/exclusions).
  const manques =
    work.collectorStatus === 'ONGOING'
      ? work.missingCount
      : work.elements.filter((e) => (e.state === 'MISSING' || e.state === 'WANTED') && !e.optional && !ecartes.has(e.key)).length
  // Without a known total, only the gaps before the last volume owned are
  // counted: the series may go on, so it is a floor, not the number missing.
  if (manques > 0) return `Il t’en manque ${work.totalKnown ? '' : 'au moins '}${manques}`
  if (work.totalKnown && work.totalCount !== null && work.ownedCount >= work.totalCount) return 'Complet'
  return ''
}

/**
 * A-20: a work made of itself alone (a game, a poster), or a finished series of
 * one volume. Its count would only ever say "1 / 1". A series that may go on keeps its count.
 */
export function estObjetUnique(work: WorkDto, terminee: boolean): boolean {
  const comptes = work.elements.filter((e) => !e.optional)
  return comptes.length === 1 && (comptes[0].key === CLE_OEUVRE_ENTIERE || (terminee && work.totalCount === 1))
}

/**
 * Is the switch "Je la complète" worth showing: something is missing, or a status is
 * set and can be taken back (owner, 2026-12-10). Not on a single object, nor on a game
 * (only games have a source of derived elements, A-20), unless a chosen status is to be undone.
 */
export function questionUtile(work: WorkDto, terminee: boolean): boolean {
  if (work.collectorStatusChosen && work.collectorStatus !== 'ONGOING') return true
  if (work.elementsSource !== null || estObjetUnique(work, terminee)) return false
  return work.collectorStatus !== 'ONGOING' || work.elements.some((e) => e.state === 'MISSING' || e.state === 'WANTED')
}

/**
 * A-20: a game with expansions counts the expansions I have, never "complete".
 * Null for any other work, and while none is owned (the game is then a single object).
 * `existantes` is null when the provider could not be read: the list is the catalog's only.
 */
export function compteDesExtensions(work: WorkDto): { chezToi: number; existantes: number | null } | null {
  // shortcut: the nature is read from the provider (BGG = expansions); a nature set on the category would replace it.
  if (work.elementsSource?.provider !== 'BGG') return null
  const extensions = work.elements.filter((e) => e.key !== CLE_OEUVRE_ENTIERE)
  const chezToi = extensions.filter((e) => e.state === 'OWNED').length
  if (chezToi === 0) return null
  return { chezToi, existantes: work.elementsSource.fallback ? null : extensions.length }
}

/** The count said in words: "1 possédé sur 6", "3 possédés, total inconnu". */
export function phraseDuCompte(work: WorkDto): string {
  const possedes = `${work.ownedCount} ${work.ownedCount > 1 ? 'possédés' : 'possédé'}`
  return work.totalCount !== null ? `${possedes} sur ${work.totalCount}` : `${possedes}, total inconnu`
}

/** "Tome 15 · vendredi 4 décembre · 7,95 €", or "Sort en décembre 2026" for the work itself. */
export function phraseProchaineSortie(sortie: WorkNextReleaseDto): string {
  const parts = parseReleaseDate(sortie.date)
  const quand = !parts
    ? sortie.date
    : parts.precision === 'DAY'
      ? libelleJour(sortie.date)
      : libelleMois(sortie.date).toLowerCase()
  const prix = sortie.price !== null ? formaterEuros(sortie.price) : null
  if (!sortie.label) {
    const phrase = parts?.precision === 'DAY' ? `Sort le ${quand}` : `Sort en ${quand}`
    return [phrase, prix].filter(Boolean).join(' · ')
  }
  return [sortie.label, quand, prix].filter(Boolean).join(' · ')
}

/**
 * The edition the works read model counts: the followed one, else the one
 * with the most owned volumes, else the first (the catalog lists the fullest
 * first). The same order as the server (MangaWorkElements.chosenEdition), so
 * the total typed on the page lands on the edition the count shows.
 */
export function editionComptee(
  editions: EditionProgressDto[],
  editionSuivie: string | null,
): EditionProgressDto | null {
  if (editions.length === 0) return null
  const normaliser = (nom: string) => nom.normalize('NFD').replace(/\p{M}/gu, '').trim().toLowerCase()
  if (editionSuivie && editionSuivie.trim()) {
    const suivie = editions.find((e) => normaliser(e.editionName) === normaliser(editionSuivie))
    if (suivie) return suivie
  }
  let meilleure = editions[0]
  for (const candidate of editions) {
    if (candidate.ownedVolumeNumbers.length > meilleure.ownedVolumeNumbers.length) meilleure = candidate
  }
  return meilleure
}

/** Where a known total comes from, said in one short phrase. */
export function provenanceDuTotal(edition: EditionProgressDto | null): string | null {
  if (!edition || edition.totalVolumes === null) return null
  if (edition.totalSource === 'MANUAL') return 'selon toi'
  // The volume search reads the BnF, then Google Books (EditionTotalBackfill).
  if (edition.totalSource === 'PROVIDER') return 'selon la BnF et Google Books'
  return null
}

/**
 * The copies a removal of this element deletes, among the copies of this
 * entity: every active copy of its variant, or every active copy of the whole
 * work (a game owned on two consoles). Empty when the copy lives elsewhere
 * (an element derived from another entity): then nothing here can remove it.
 */
export function copiesARetirer(element: WorkElementDto, copies: OwnershipResponse[]): OwnershipResponse[] {
  if (element.state !== 'OWNED') return []
  return copies.filter((copie) => {
    if (copie.status !== 'OWNED') return false
    if (element.variantId) return copie.variantId === element.variantId
    if (element.key === CLE_OEUVRE_ENTIERE) return !copie.variantId
    return copie.id === element.ownershipId
  })
}

/**
 * How the page lays a work out: the work itself (`whole`), what its grid shows
 * (`pieces`), and the other works around it (`related`: the games of a licence are
 * works of their own, never pieces to complete).
 */
export function layoutOf(work: WorkDto | null, terminee: boolean, compteParEditions: boolean) {
  const elements = work?.elements ?? []
  const whole = compteParEditions ? null : (elements.find((e) => e.key === CLE_OEUVRE_ENTIERE) ?? null)
  const others = elements.filter((e) => e !== whole)
  const provider = work?.elementsSource?.provider
  const alone = !!work && !!whole && provider !== 'BGG' && (provider === 'IGDB' || estObjetUnique(work, terminee))
  return alone ? { whole, pieces: [], related: others } : { whole, pieces: others, related: [] }
}

/** The external id a derived element carries in its key, to wish it as a work of its own. */
export function sourceIdOf(element: WorkElementDto): Record<string, string> {
  const [, provider, id] = /^(igdb|bgg)-(.+)$/.exec(element.key) ?? []
  return provider ? { [`${provider}Id`]: id } : {}
}

/** Past this many elements a cover would be too small to recognise: the grid shows numbers. */
const MOST_COVERS = 48

/** Whether the elements are drawn as numbers, their cover showing on the left only. */
export function asNumbers(pieces: WorkElementDto[]): boolean {
  return pieces.length > MOST_COVERS && pieces.some((e) => e.number !== null)
}
