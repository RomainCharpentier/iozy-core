import { comparableText } from '@/common/lib/comparableText'
import { ratingsOf } from '@/common/lib/experiences'
import { collecteParTome } from '@/common/lib/typeDeCollection'
import { workKey } from '@/common/lib/workKey'
import type { LovedWorkDto } from '@/common/api/home'
import type { Idee } from '@/common/hooks/useIdees'
import type { Objet } from '@/common/components/Rangee'
import type { EntityTypeDto, ExperienceResponse, WorkProgressDto } from '@/common/types/api'

/**
 * The home page (lot 506): what to discover, from what one has. A pure
 * function: the same data gives the same page. Nothing here knows a manga from
 * a board game.
 */

/** A work one owns, with one's rating. */
export interface Mine {
  entityId: string
  entityTypeId: string
  title: string
  cover: string | null
  rating: number | null
  /** How many volumes or copies. */
  ownedCount: number
}

/** An idea, with the works its reason names: owned, or read elsewhere and rated well. */
export interface Reco extends Idee {
  from: Mine[]
  /** It comes from what one liked, not only from what one has. */
  fromLiked: boolean
}

export interface Home {
  mine: Mine[]
  recos: Reco[]
  reading: Objet[]
  collection: Objet[]
}

const ROW = 12
const MAX_CITED = 3
const LIKED = 7

export function composeHome({ works, experiences, ideas, loved, types }: { works: WorkProgressDto[]; experiences: ExperienceResponse[]; ideas: Idee[]; loved: LovedWorkDto[]; types: EntityTypeDto[] }): Home {
  const inVolumes = new Set(types.filter((t) => collecteParTome(t.code)).map((t) => t.id))
  const ratings = ratingsOf(experiences)
  const owned = works.filter((w) => w.ownedCount > 0).sort((a, b) => (b.lastMovedAt ?? '').localeCompare(a.lastMovedAt ?? ''))
  const mine = owned.map((w) => ({
    entityId: w.entityId,
    entityTypeId: w.entityTypeId,
    title: w.title,
    cover: w.coverImageUrl,
    rating: ratings.get(w.entityId) ?? null,
    ownedCount: w.ownedCount,
  }))
  const known = new Set(works.map(workKey))
  const ownedIds = new Set(owned.map((w) => w.entityId))
  const canLead = [...mine, ...loved.filter((w) => !ownedIds.has(w.entityId)).map((w) => ({ ...w, ownedCount: 0 }))]
  const withReason = (idea: Idee): Reco => {
    const from = citedIn(idea.why, canLead)
    return { ...idea, from, fromLiked: from.length > 0 && (from.every((w) => (w.rating ?? 0) >= LIKED) || from.some((w) => !ownedIds.has(w.entityId))) }
  }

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
    recos: ideas.filter((i) => i.imageUrl && !known.has(workKey(i))).map(withReason),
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

/** The works a reason names, in the order it names them. The longest title first: "Naruto Shippuden" does not name Naruto. */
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
