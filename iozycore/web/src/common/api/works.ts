import { del, get, post, put } from './client'
import type {
  DiscoveryCandidateDto,
  ExclusionDto,
  CollectionSummaryDto,
  CollectorStatus,
  CollectorStatusDto,
  PocketWorkDto,
  WorkDto,
  WorkProgressDto,
} from '@/common/types/api'

/** One work with its elements and counts - the single entity page, for every type
 *  (a custom type gets its variants, or the work itself). 404 for an unknown work. */
export function fetchWork(entityId: string, edition: string | null = null): Promise<WorkDto> {
  return get<WorkDto>(`/works/${encodeURIComponent(entityId)}${inEdition(edition)}`)
}

const inEdition = (edition: string | null) => (edition === null ? '' : `?edition=${encodeURIComponent(edition)}`)

/** Every work the account owns or wishes, most recently moved first (home, "to buy"). */
export function listWorks(): Promise<WorkProgressDto[]> {
  return get<WorkProgressDto[]>('/works')
}

/** Every owned or wished work with the numbers owned and missing: the copy kept for a check without network. */
export function fetchPocket(): Promise<PocketWorkDto[]> {
  return get<PocketWorkDto[]>('/works/pocket')
}

/** The objects of the collection: one active copy = one object, and this month's additions. */
export function fetchCollectionSummary(): Promise<CollectionSummaryDto> {
  return get<CollectionSummaryDto>('/works/summary')
}

/** Idempotent. A paused or dropped work still lists its missing elements but counts none. */
export function setCollectorStatus(entityId: string, status: CollectorStatus): Promise<CollectorStatusDto> {
  return put<CollectorStatusDto>(`/works/${encodeURIComponent(entityId)}/collector-status`, { status })
}

/** The elements the collector excluded ("Pas ce tome"), to take one back. */
/** What this account wrote about the work ("Mes remarques"): no other account reads it. */
export function fetchRemark(entityId: string): Promise<string> {
  return get<{ text: string }>(`/works/${encodeURIComponent(entityId)}/remark`).then((remark) => remark.text)
}

/** An empty text removes the remark. */
export function saveRemark(entityId: string, text: string): Promise<void> {
  return put<void>(`/works/${encodeURIComponent(entityId)}/remark`, { text })
}

export function listExclusions(): Promise<ExclusionDto[]> {
  return get<ExclusionDto[]>('/works/exclusions')
}

/** "Pas ce tome": listed, never counted as missing again. Idempotent. 404 unknown element. */
export function excludeElement(entityId: string, elementKey: string): Promise<void> {
  return put<void>(`/works/${encodeURIComponent(entityId)}/elements/${encodeURIComponent(elementKey)}/exclusion`)
}

/** Counts an excluded element again. Idempotent. */
export function includeElement(entityId: string, elementKey: string): Promise<void> {
  return del<void>(`/works/${encodeURIComponent(entityId)}/elements/${encodeURIComponent(elementKey)}/exclusion`)
}

/** "Je les ai" on several works of the catalogue: all or none, a work already owned is not added again. */
export function ownWorks(entityIds: string[]): Promise<{ added: number }> {
  return post<{ added: number }>('/works/own', { entityIds })
}

/** "Je l'ai" on one element (a missing volume, expansion or game of the licence), through the add
 *  path. Idempotent. Returns the work as it now stands. 404 unknown element; 409 a gap that only
 *  the add field can fill. */
export function ownWorkElement(entityId: string, elementKey: string, edition: string | null = null): Promise<WorkDto> {
  return post<WorkDto>(
    `/works/${encodeURIComponent(entityId)}/elements/${encodeURIComponent(elementKey)}/own${inEdition(edition)}`,
  )
}

/** What a work is about and where the collector stopped; texts are null when none can be given (see `note`). */
export interface WorkStoryDto {
  summary: string | null
  soFar: string | null
  upTo: number | null
  ai: boolean
  note: string | null
  /** When the text was written, if the server kept it from an earlier visit (ISO instant); null when just written. */
  cachedAt: string | null
}

/** The summary of a work, written by a language model on the server. Slow: ask it on demand. */
export function fetchWorkStory(entityId: string): Promise<WorkStoryDto> {
  return get<WorkStoryDto>(`/works/${entityId}/story`)
}

/** What the readers of a work also like; empty when its universe has no such signal. Slow: it asks a provider. */
export function fetchLikedWith(entityId: string): Promise<DiscoveryCandidateDto[]> {
  return get<DiscoveryCandidateDto[]>(`/works/${encodeURIComponent(entityId)}/liked-with`)
}
