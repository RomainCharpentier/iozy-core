import { knownVolumes } from '@/common/components/pickFromCatalogue/pickable'
import type { ToRegister } from '@/common/hooks/useRegister'
import { coverImageUrlFrom } from '@/common/lib/coverImage'
import { identifiantsSource } from '@/common/lib/sourceDetails'
import { workKey } from '@/common/lib/workKey'
import type { EntityResponse, EntityTypeDto } from '@/common/types/api'

export type Answer = 'have' | 'want' | 'no'

/** A cover to answer. */
export interface Card extends ToRegister {
  key: string
  /** Its id at its source, or null for a work typed by hand. */
  id: string | null
  /** Its page, when the catalogue has one. */
  entityId?: string
  /** The ids of works its readers or players also like. */
  near: string[]
  /** Its place among the best known works of its category, from 0. */
  rank: number
}

export interface Answered {
  card: Card
  answer: Answer
}

export interface KnownWork {
  title: string
  cover: string
  attributes: Record<string, unknown>
  near: string[]
}

/** The first cards are works everybody knows, whatever is answered. */
const OPENING = 5
/** Where a work found on the way stands: after the famous ones. */
const FOUND_RANK = 40

export function sourceId(attributes: Record<string, unknown>): string | null {
  return Object.values(identifiantsSource(attributes))[0] ?? null
}

export function cardOf(work: ToRegister & { entityId?: string }, near: string[] = [], rank = FOUND_RANK): Card {
  return { ...work, key: workKey({ entityTypeId: work.type.id, title: work.title }), id: sourceId(work.attributes), near, rank }
}

/**
 * Every card of the chosen categories, best known first, one category after the
 * other. The catalogue adds its own works; what it already has under another
 * title keeps the title of the catalogue, or it would be registered twice.
 */
export function buildCards(types: EntityTypeDto[], known: Record<string, KnownWork[]>, catalogue: EntityResponse[]): Card[] {
  const lists = types.map((type) => {
    const here = catalogue
      .filter((work) => work.entityTypeId === type.id && coverImageUrlFrom(work.attributes))
      .map((work) => ({ entityId: work.id, title: work.title, type, cover: coverImageUrlFrom(work.attributes), attributes: work.attributes, edition: knownVolumes(work)?.edition || undefined }))
    const famous = (known[type.code] ?? []).map((work, rank) => {
      const card = cardOf({ title: work.title, type, cover: work.cover, attributes: work.attributes }, work.near, rank)
      const same = here.find((other) => sameWork(cardOf(other), card))
      return same ? cardOf(same, work.near, rank) : card
    })
    return [...famous, ...here.map((work) => cardOf(work)).filter((card) => !famous.some((other) => sameWork(other, card)))]
  })
  const longest = Math.max(0, ...lists.map((list) => list.length))
  return Array.from({ length: longest }, (_, i) => lists.flatMap((list) => list.slice(i, i + 1))).flat()
}

export function sameWork(a: Card, b: Card): boolean {
  return a.key === b.key || (a.type.id === b.type.id && a.id !== null && a.id === b.id)
}

function linked(a: Card, b: Card): boolean {
  return a.type.id === b.type.id && ((b.id !== null && a.near.includes(b.id)) || (a.id !== null && b.near.includes(a.id)))
}

/** How much a card deserves to come next: close to what was kept, far from what was refused. */
function score(card: Card, answers: Answered[]): number {
  let total = -card.rank * 0.02
  answers.forEach(({ card: seen, answer }, i) => {
    const recent = i >= answers.length - 3 ? 0.5 : 0
    if (linked(seen, card)) total += answer === 'no' ? -1.2 : 2 + recent
    else if (seen.type.id === card.type.id) total += answer === 'no' ? -0.18 : 0.12
  })
  return total
}

/** The next cards, after the ones already on the table. */
export function nextCards(cards: Card[], answers: Answered[], table: Card[], size: number): Card[] {
  const next = [...table]
  const free = cards.filter((card) => !answers.some((a) => sameWork(a.card, card)) && !table.some((c) => sameWork(c, card)))
  while (next.length < size && free.length > 0) {
    let best = 0
    if (answers.length + next.length >= OPENING) {
      const scores = free.map((card) => score(card, answers))
      best = scores.indexOf(Math.max(...scores))
    }
    next.push(...free.splice(best, 1))
  }
  return next
}

/** The deck, with what the sources found on the way: a new card, or one more link for a card already there. */
export function withFound(cards: Card[], found: Card[]): Card[] {
  const all = [...cards]
  for (const card of found) {
    const at = all.findIndex((other) => sameWork(other, card))
    if (at < 0) all.push(card)
    else all[at] = { ...all[at], near: [...all[at].near, ...card.near] }
  }
  return all
}

/** The large size of a cover, for the hosts known to have one. */
export function largeCover(url: string): string {
  return url.replace('/cover/medium/', '/cover/large/').replace('/t_cover_big/', '/t_cover_big_2x/')
}
