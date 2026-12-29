import { comparableText } from '@/common/lib/comparableText'
import { ratingsOf } from '@/common/lib/experiences'
import { collecteParTome } from '@/common/lib/typeDeCollection'
import type { EntityTypeDto, ExperienceResponse, WorkProgressDto } from '@/common/types/api'

/**
 * The home page (lot 506): what to discover, from what one has. A pure
 * function: the same data gives the same page. Nothing here knows a manga from
 * a board game.
 */

/** One idea of the day, as the server gives it. */
export interface Idee {
  title: string
  imageUrl: string | null
  entityTypeId: string
  why: string
  /** What its source says: a work registered from an idea gets a full page. */
  attributes: Record<string, unknown>
}

/** A work one owns, with one's rating. */
export interface Mine {
  entityId: string
  entityTypeId: string
  title: string
  cover: string | null
  rating: number | null
}

/** The same title can be a manga and a game: they are two works. */
export function workKey(work: { entityTypeId: string; title: string }): string {
  return `${work.entityTypeId} ${comparableText(work.title)}`
}

/** An idea, with the owned works its reason names. */
export interface Reco extends Idee {
  from: Mine[]
}

/** A cover in a row. */
export interface Objet {
  cle: string
  titre: string
  sousTitre: string
  couverture: string | null
  secours?: string | null
  entityTypeId: string | null
  lien: string
}

export interface Home {
  mine: Mine[]
  recos: Reco[]
  reading: Objet[]
  collection: Objet[]
}

/** Below this many works, the page first asks what one has. */
export const NEWCOMER = 3
const ROW = 12
const MAX_CITED = 3

export function composeHome({ works, experiences, ideas, types }: { works: WorkProgressDto[]; experiences: ExperienceResponse[]; ideas: Idee[]; types: EntityTypeDto[] }): Home {
  const inVolumes = new Set(types.filter((t) => collecteParTome(t.code)).map((t) => t.id))
  const ratings = ratingsOf(experiences)
  const owned = works.filter((w) => w.ownedCount > 0).sort((a, b) => (b.lastMovedAt ?? '').localeCompare(a.lastMovedAt ?? ''))
  const mine = owned.map((w) => ({
    entityId: w.entityId,
    entityTypeId: w.entityTypeId,
    title: w.title,
    cover: w.coverImageUrl,
    rating: ratings.get(w.entityId) ?? null,
  }))
  const known = new Set(works.map(workKey))

  // The last experience of each work. A day has no hour: started and finished the same day is finished.
  const started = (e: ExperienceResponse) => (e.experienceType === 'IN_PROGRESS' ? 1 : 0)
  const last = new Map<string, ExperienceResponse>()
  for (const e of [...experiences].sort((a, b) => b.occurredAt.localeCompare(a.occurredAt) || started(a) - started(b)))
    if (!last.has(e.entityId)) last.set(e.entityId, e)

  const cover = (w: WorkProgressDto): Objet => ({
    cle: w.entityId,
    titre: w.title,
    sousTitre: [howMany(w, inVolumes.has(w.entityTypeId)), ratings.has(w.entityId) ? `${ratings.get(w.entityId)} sur 10` : ''].filter(Boolean).join(' · '),
    couverture: w.coverImageUrl,
    entityTypeId: w.entityTypeId,
    lien: `/entity/${w.entityId}`,
  })

  return {
    mine,
    // Without a cover, there is nothing to look at; an idea now owned or wished has had its answer.
    recos: ideas.filter((i) => i.imageUrl && !known.has(workKey(i))).map((i) => ({ ...i, from: citedIn(i.why, mine) })),
    reading: owned
      .filter((w) => last.get(w.entityId)?.experienceType === 'IN_PROGRESS')
      .sort((a, b) => last.get(b.entityId)!.occurredAt.localeCompare(last.get(a.entityId)!.occurredAt))
      .map(cover),
    collection: owned.map(cover),
  }
}

/** "5 sur 43", "12 tomes", or nothing for a work owned as one piece. */
function howMany(w: WorkProgressDto, inVolumes: boolean): string {
  if (w.totalCount && w.totalCount > 1) return `${w.ownedCount} sur ${w.totalCount}`
  return inVolumes ? `${w.ownedCount} ${w.ownedCount > 1 ? 'tomes' : 'tome'}` : ''
}

/** The owned works a reason names, in the order it names them. The longest title first: "Naruto Shippuden" does not name Naruto. */
export function citedIn(why: string, mine: Mine[]): Mine[] {
  let text = ` ${comparableText(why)} `
  const found: { at: number; work: Mine }[] = []
  for (const work of [...mine].sort((a, b) => b.title.length - a.title.length)) {
    const title = comparableText(work.title)
    const at = title ? text.indexOf(` ${title} `) : -1
    if (at < 0) continue
    found.push({ at, work })
    // Same length, so the places of the others do not move.
    text = text.slice(0, at + 1) + '\u0000'.repeat(title.length) + text.slice(at + 1 + title.length)
  }
  return found.sort((a, b) => a.at - b.at).slice(0, MAX_CITED).map((f) => f.work)
}

/** The ideas of each work, the best rated work first; a work with fewer than `least` ideas makes no row. */
export function rowsByWork(recos: Reco[], least: number): { work: Mine; recos: Reco[] }[] {
  const byWork = new Map<string, { work: Mine; recos: Reco[] }>()
  for (const reco of recos) {
    const work = reco.from[0]
    if (!work) continue
    if (!byWork.has(work.entityId)) byWork.set(work.entityId, { work, recos: [] })
    byWork.get(work.entityId)!.recos.push(reco)
  }
  return [...byWork.values()]
    .filter((row) => row.recos.length >= least)
    .sort((a, b) => (b.work.rating ?? 6) - (a.work.rating ?? 6))
    .map((row) => ({ ...row, recos: row.recos.slice(0, ROW) }))
}

export function rowTitle(work: Mine): string {
  return work.rating !== null ? `Tu as mis ${work.rating} à ${work.title}` : `Parce que tu as ${work.title}`
}
