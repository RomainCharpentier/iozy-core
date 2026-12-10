import type { ReleaseEntryDto, ToBuyLineDto } from '@/common/types/api'
import { libelleMois } from '@/common/lib/releaseDate'

/**
 * The rules of the releases page that break silently: which release comes
 * next, how many days are left, which categories the filters offer, and how
 * the list is grouped (lot 215).
 */

export interface MoisDeSorties {
  /** "2026-10" */
  mois: string
  entries: ReleaseEntryDto[]
}

/**
 * The releases in calendar order, grouped by month - the list of
 * everything that is coming. Within a month, those dated to the day first, in
 * the order of the days; those known to the month only close the march: they cannot
 * be placed, so they are not put in front.
 */
export function grouperParMois(entries: ReleaseEntryDto[]): MoisDeSorties[] {
  const triees = [...entries].sort((a, b) => {
    const [ka, kb] = [cleDeTri(a), cleDeTri(b)]
    return ka < kb ? -1 : ka > kb ? 1 : 0
  })
  const parMois = new Map<string, ReleaseEntryDto[]>()
  for (const entry of triees) {
    const mois = entry.date.slice(0, 7)
    const sorties = parMois.get(mois) ?? []
    sorties.push(entry)
    parMois.set(mois, sorties)
  }
  return [...parMois.entries()].map(([mois, e]) => ({ mois, entries: e }))
}

/** "2026-10-14" as it is; "2026-10" becomes "2026-10-99", after all the days of the month. */
function cleDeTri(entry: ReleaseEntryDto): string {
  return entry.precision === 'MONTH' ? `${entry.date}-99` : entry.date
}

/** A work can come out several times in the month (two volumes): the key carries what comes out, not only who. */
export function cleDeSortie(entry: Pick<ReleaseEntryDto, 'entityId' | 'label' | 'date'>): string {
  return `${entry.entityId}|${entry.label}|${entry.date}`
}

/**
 * The categories that have releases, in order of appearance - what the filter
 * chips offer. Read from the data, never from a list of known universes: a
 * custom type with a dated release gets its chip like the others.
 */
export function compterParCategorie(entries: ReleaseEntryDto[]): Map<string, number> {
  const comptes = new Map<string, number>()
  for (const entry of entries) comptes.set(entry.entityTypeId, (comptes.get(entry.entityTypeId) ?? 0) + 1)
  return comptes
}

/**
 * The release the countdown is about: the first one known to the day, from
 * today on. A release known to the month only cannot be counted down - it
 * becomes the next one only when nothing is dated to the day.
 */
export function prochaineSortie(entries: ReleaseEntryDto[], aujourdHui: string): ReleaseEntryDto | null {
  const aVenir = grouperParMois(entries).flatMap((m) => m.entries)
  return (
    aVenir.find((e) => e.precision === 'DAY' && e.date >= aujourdHui) ??
    aVenir.find((e) => e.precision === 'MONTH' && e.date >= aujourdHui.slice(0, 7)) ??
    null
  )
}

/** Whole days from today to a day, in local dates: 0 today, 1 tomorrow. */
export function joursAvant(jour: string, aujourdHui: string): number {
  const [a, m, j] = jour.split('-').map(Number)
  const [a0, m0, j0] = aujourdHui.split('-').map(Number)
  return Math.round((Date.UTC(a, m - 1, j) - Date.UTC(a0, m0 - 1, j0)) / 86_400_000)
}

/** What the collection does not have yet: a volume missing from an owned series, or a wished work. */
export function estManquante(entry: Pick<ReleaseEntryDto, 'relation'>): boolean {
  return entry.relation === 'MISSING' || entry.relation === 'WANTED'
}

/** The big number and the word under it: "5 jours", "1 jour", "Aujourd'hui". */
export function compteARebours(entry: ReleaseEntryDto, aujourdHui: string): { nombre: string; mot: string } {
  if (entry.precision === 'MONTH') return { nombre: libelleMois(entry.date), mot: 'date à préciser' }
  const jours = joursAvant(entry.date, aujourdHui)
  if (jours <= 0) return { nombre: "Aujourd'hui", mot: '' }
  if (jours === 1) return { nombre: 'Demain', mot: '' }
  return { nombre: String(jours), mot: 'jours' }
}

/**
 * The two spellings of the same feed. `webcal://` opens the agenda app of the
 * device directly (Apple Calendrier, Outlook); Google Agenda wants the
 * `https://` link pasted in "Ajouter depuis une URL".
 */
export function liensAbonnement(feedPath: string, origine: string): { https: string; webcal: string } {
  const https = `${origine}${feedPath}`
  return { https, webcal: https.replace(/^https?:\/\//, 'webcal://') }
}

const JOUR_LONG = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })
const MOIS_LONG = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric', timeZone: 'UTC' })

/** "le jeudi 10 décembre, dans 6 jours", "aujourd'hui", "en janvier 2027, date à préciser". */
export function quandSort(entry: Pick<ReleaseEntryDto, 'date' | 'precision'>, aujourdHui: string): string {
  if (entry.precision !== 'DAY') {
    const [a, m] = entry.date.split('-').map(Number)
    return `en ${MOIS_LONG.format(new Date(Date.UTC(a, m - 1, 1)))}, date à préciser`
  }
  const jours = joursAvant(entry.date, aujourdHui)
  const jour = JOUR_LONG.format(new Date(`${entry.date}T00:00:00Z`))
  if (jours <= 0) return `aujourd'hui, ${jour}`
  return `le ${jour}, dans ${jours} jour${jours > 1 ? 's' : ''}`
}

/** "Dandadan 17", "Hades II": the short name the lists of the column join. */
export function nomCourt(entry: Pick<ReleaseEntryDto, 'entityTitle' | 'volumeNumber'>): string {
  return entry.volumeNumber != null ? `${entry.entityTitle} ${entry.volumeNumber}` : entry.entityTitle
}

/** "Spy × Family 17": the short name of a line to buy, for the lists of the column. */
export function nomCourtLigne(ligne: ToBuyLineDto): string {
  const numero = ligne.elements[0]?.number
  return numero != null ? `${ligne.title} ${numero}` : ligne.title
}

/** "mars 2027": a month inside a sentence. */
export function moisDansLaPhrase(date: string): string {
  return libelleMois(date.slice(0, 7)).toLocaleLowerCase('fr')
}

export interface ResumeSorties {
  /** The next release known to the day, or null: a month alone cannot be counted down. */
  prochaine: ReleaseEntryDto | null
  annoncees: number
  /** The month of the last release announced ("mars 2027"), or null when nothing is. */
  jusquA: string | null
  /** The releases known to the month only, in calendar order. */
  aPreciser: ReleaseEntryDto[]
}

/**
 * The column of the page (A-21, maquette `sorties.html`): the next release in
 * big, how many are announced and until when, which dates the publisher has not
 * given yet. Read from what the filters keep.
 */
export function resumerSorties(entries: ReleaseEntryDto[], aujourdHui: string): ResumeSorties {
  const ordre = grouperParMois(entries).flatMap((m) => m.entries)
  const derniere = ordre.at(-1)
  return {
    prochaine: ordre.find((e) => e.precision === 'DAY' && e.date >= aujourdHui) ?? null,
    annoncees: ordre.length,
    jusquA: derniere ? moisDansLaPhrase(derniere.date) : null,
    aPreciser: ordre.filter((e) => e.precision === 'MONTH'),
  }
}
