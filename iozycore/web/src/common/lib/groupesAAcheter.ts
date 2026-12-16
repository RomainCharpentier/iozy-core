import type { ToBuyLineDto } from '@/common/types/api'
import { libelleJour, libelleMois, parseReleaseDate } from '@/common/lib/releaseDate'
import { apresLeProchain } from '@/common/lib/libellesAchat'

/**
 * The four reasons of "À acheter" (A-19, maquette `a-acheter.html`): what is
 * out and not here yet, the rest of the series one continues, the wishes, and
 * what comes soon. A line sits in one group only; an empty group is not shown.
 */
export interface GroupesAAcheter {
  sortis: ToBuyLineDto[]
  suite: ToBuyLineDto[]
  envies: ToBuyLineDto[]
  bientot: ToBuyLineDto[]
}

/** The next volume shows its own cover; an expansion does not stand for its game: the box does. */
export function coverOfLine(line: ToBuyLineDto): string | null {
  const next = line.elements[0]
  return (next?.number != null ? next.coverImageUrl : null) ?? line.coverImageUrl ?? next?.coverImageUrl ?? null
}

/** The date of the line's next element, or of the line: "2026-11-27", "2026-12", or null. */
export function dateDeLaLigne(ligne: ToBuyLineDto): string | null {
  return ligne.elements[0]?.releaseDate ?? ligne.releaseDate
}

/** Days from today to a day ("2026-12-09"); null for a month or no date. */
export function joursJusqua(date: string | null, aujourdHui: string): number | null {
  const parts = parseReleaseDate(date)
  if (!parts || parts.precision !== 'DAY' || !date) return null
  return Math.round((Date.parse(date) - Date.parse(aujourdHui)) / 86_400_000)
}

/** Already out: a day on or before today, or a month before this one. */
function estSorti(date: string | null, aujourdHui: string): boolean {
  const parts = parseReleaseDate(date)
  if (!parts || !date) return false
  return parts.precision === 'DAY' ? date <= aujourdHui : date < aujourdHui.slice(0, 7)
}

/** Out in the last three months: recent enough to be news, not a gap of years. */
const RECENT_JOURS = 92

export function grouperLignes(lignes: ToBuyLineDto[], aujourdHui: string): GroupesAAcheter {
  const groupes: GroupesAAcheter = { sortis: [], suite: [], envies: [], bientot: [] }
  for (const ligne of lignes) {
    const date = dateDeLaLigne(ligne)
    const jours = joursJusqua(date, aujourdHui)
    const recent = estSorti(date, aujourdHui) && (jours === null || jours >= -RECENT_JOURS)
    if (ligne.kind === 'UPCOMING') (recent || estSorti(date, aujourdHui) ? groupes.sortis : groupes.bientot).push(ligne)
    else if (ligne.kind === 'WISH') groupes.envies.push(ligne)
    else (recent ? groupes.sortis : groupes.suite).push(ligne)
  }
  return groupes
}

/** "le 9 décembre", "en janvier 2027". */
function quand(date: string): string {
  const parts = parseReleaseDate(date)
  if (!parts) return date
  return parts.precision === 'DAY' ? `le ${libelleJour(date).replace(/^\S+ /, '')}` : `en ${libelleMois(date).toLocaleLowerCase('fr')}`
}

/** Why the line is there, in a few words, for its group. */
export function raisonDeLaLigne(ligne: ToBuyLineDto, groupe: keyof GroupesAAcheter, aujourdHui: string, typeLabel?: string): string {
  const date = dateDeLaLigne(ligne)
  const autres = apresLeProchain(ligne).length
  const ensuite = autres > 0 ? ` · et ${autres} ${autres > 1 ? 'autres' : 'autre'} ensuite` : ''
  if (groupe === 'sortis') return `${date ? `sorti ${quand(date)}` : 'sorti'}${ensuite}`
  if (groupe === 'bientot') {
    if (!date) return 'bientôt'
    const jours = joursJusqua(date, aujourdHui)
    const dans = jours === null ? '' : jours === 0 ? ' · aujourd’hui' : jours === 1 ? ' · demain' : ` · dans ${jours} jours`
    return `sort ${quand(date)}${dans}`
  }
  if (groupe === 'envies') {
    const element = ligne.elements[0]
    const precision = element && element.key !== 'work' && !/^Tome \d+$/.test(element.label) ? ` · ${element.label}` : ''
    return `${typeLabel ?? 'dans tes envies'}${precision}`
  }
  return autres > 0 ? `et ${autres} ${autres > 1 ? 'autres' : 'autre'} ensuite` : 'le dernier qui te manque'
}

/**
 * How many things are on sale and not here yet: the elements of every group
 * but "bientot" (Mes manques, the count of its tab). What comes later is in
 * the Frise view, not in this number.
 */
export function compterEnVente(lignes: ToBuyLineDto[], aujourdHui: string): number {
  const { sortis, suite, envies } = grouperLignes(lignes, aujourdHui)
  return [...sortis, ...suite, ...envies].reduce((total, ligne) => total + Math.max(1, ligne.elements.length), 0)
}
