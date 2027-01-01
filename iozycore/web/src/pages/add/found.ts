import { knownVolumes } from '@/common/components/pickFromCatalogue/pickable'
import type { SourceWork } from '@/common/hooks/useSourceSearch'
import { comparableText } from '@/common/lib/comparableText'
import { coverImageUrlFrom } from '@/common/lib/coverImage'
import { indicesDe } from '@/common/lib/indicesOeuvre'
import { otherSourceWork, sameSourceWork } from '@/common/lib/sourceDetails'
import { collecteParTome } from '@/common/lib/typeDeCollection'
import { workKey } from '@/common/lib/workKey'
import type { EntityResponse, EntityTypeDto, MetadataCandidateDto, WorkProgressDto } from '@/common/types/api'
import { sousTitreCatalogue } from './sousTitreCatalogue'

/** A work on the search page, wherever it comes from: the installation, a source, or the ideas. */
export interface Found {
  /** Its category and its title: the same before and after it gets a page. */
  key: string
  title: string
  longTitle: string
  type: EntityTypeDto
  cover: string | null
  attributes: Record<string, unknown>
  /** The edition the catalogue knows best, for a series. */
  edition?: string
  /** How many volumes exist, for a series. */
  total?: number
  /** Its page, when it has one. */
  entityId?: string
  candidate?: MetadataCandidateDto
  /** What I have of it; undefined for a work neither owned nor wished. */
  mine?: WorkProgressDto
}

/** My works, by page and by title: a work of a source is mine too when it has the same title. */
export function myWorks(works: WorkProgressDto[]) {
  const byId = new Map(works.map((w) => [w.entityId, w]))
  const byKey = new Map(works.map((w) => [workKey(w), w]))
  return (entityId: string | undefined, key: string) => (entityId ? byId.get(entityId) : byKey.get(key))
}
type MyWorks = ReturnType<typeof myWorks>

export function fromEntity(entity: EntityResponse, type: EntityTypeDto, mine: MyWorks): Found {
  const key = workKey(entity)
  const known = collecteParTome(type.code) ? knownVolumes(entity) : null
  return {
    key,
    title: entity.title,
    longTitle: entity.title,
    type,
    cover: coverImageUrlFrom(entity.attributes),
    attributes: entity.attributes,
    edition: known?.edition || undefined,
    total: totalOf(entity.attributes, type) ?? known?.last,
    entityId: entity.id,
    mine: mine(entity.id, key),
  }
}

/** @param here the works of this category the installation found: one of them may be this work, or only its namesake */
export function fromSource({ candidate, title, longTitle }: SourceWork, type: EntityTypeDto, mine: MyWorks, here: Found[]): Found {
  const key = workKey({ entityTypeId: type.id, title })
  const page = here.find((work) => sameSourceWork(work.attributes, candidate.attributes))
  if (page) return { ...page, candidate }
  const own = here.some((work) => work.key === key && otherSourceWork(work.attributes, candidate.attributes)) ? undefined : mine(undefined, key)
  return {
    key,
    title,
    longTitle,
    type,
    cover: candidate.imageUrl,
    attributes: candidate.attributes,
    total: totalOf(candidate.attributes, type),
    entityId: own?.entityId,
    candidate,
    mine: own,
  }
}

function totalOf(attributes: Record<string, unknown>, type: EntityTypeDto): number | undefined {
  return collecteParTome(type.code) ? indicesDe(attributes).totalVolumes : undefined
}

/** The same work told by two sources is shown once; the first one told wins. Two namesakes are two works. */
export function onlyOnce(works: Found[]): Found[] {
  const kept: Found[] = []
  for (const work of works) {
    const namesakes = kept.filter((other) => workKey({ entityTypeId: other.type.id, title: other.title }) === workKey({ entityTypeId: work.type.id, title: work.title }))
    if (kept.some((other) => other.type.id === work.type.id && sameSourceWork(other.attributes, work.attributes))) continue
    if (namesakes.some((other) => !otherSourceWork(other.attributes, work.attributes))) continue
    kept.push(namesakes.length > 0 ? { ...work, key: `${work.key} ${namesakes.length + 1}` } : work)
  }
  return kept
}

/** How far a title is from what is typed: 0 is the title itself, 1 holds its words, 2 is a guess of the source. */
function distance(work: Found, typed: string): number {
  const title = comparableText(work.title)
  return title === typed ? 0 : ` ${title}`.includes(` ${typed}`) ? 1 : 2
}

export function isExact(work: Found, text: string): boolean {
  return distance(work, comparableText(text)) === 0
}

/**
 * The work one most likely means: the nearest title, then what I have, then
 * what the installation knows, then the category I have the most of (the game
 * "Bleach" nobody knows does not hide the manga).
 */
export function bestAnswer(works: Found[], text: string, mine: WorkProgressDto[]): Found | undefined {
  const typed = comparableText(text)
  const rank = (work: Found) => [
    distance(work, typed),
    work.mine?.ownedCount ? 0 : work.entityId ? 1 : 2,
    -mine.filter((w) => w.entityTypeId === work.type.id).length,
    comparableText(work.title).startsWith(typed) ? 0 : 1,
  ]
  const before = (a: number[], b: number[]) => {
    const i = a.findIndex((n, at) => n !== b[at])
    return i >= 0 && a[i] < b[i]
  }
  return works.reduce<Found | undefined>((best, work) => (!best || before(rank(work), rank(best)) ? work : best), undefined)
}

/** "Tite Kubo · 2001 · 74 tomes". */
export function factsOf(work: Found): string {
  const [year, author] = (sousTitreCatalogue(work.attributes) ?? '').split(/ · (.*)/s)
  const facts = /^\d{4}$/.test(year) ? [author, year] : [sousTitreCatalogue(work.attributes)]
  return [...facts, work.total && work.total > 1 && `${work.total} tomes`].filter(Boolean).join(' · ')
}
