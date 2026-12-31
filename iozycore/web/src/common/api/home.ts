import { buildQuery, del, get, post, put } from './client'

/** What a work is about, in two sentences, and what helps to choose it. */
export interface PitchDto {
  summary: string | null
  genre: string | null
  /** How a game is played: "En solo". */
  mode: string | null
}

/** One recommended work, and why: the sentence of the model, or the owned work it is close to. */
export interface RecommendationDto {
  title: string
  entityTypeId: string
  imageUrl: string | null
  why: string
  /** What its source says: author, number of volumes, source ids. */
  attributes: Record<string, unknown>
  /** null: not written yet (see writePitches). */
  pitch?: PitchDto | null
}

/** A work the account rated well without owning it: a reason may name it. */
export interface LovedWorkDto {
  entityId: string
  entityTypeId: string
  title: string
  cover: string | null
  rating: number
}

export interface RecommendationsDto {
  items: RecommendationDto[]
  /** false: the catalog sources made the list alone. */
  ai: boolean
  note: string | null
  loved?: LovedWorkDto[]
}

/** Works the account does not own and may like. Slow (a model, then the catalog sources): call it sparingly. */
export function fetchRecommendations(): Promise<RecommendationsDto> {
  return get<RecommendationsDto>('/home/recommendations')
}

/** What works are about, in the order asked; null where nobody could say. One question to the model for all. */
export function writePitches(works: { title: string; entityTypeId: string }[]): Promise<(PitchDto | null)[]> {
  return post<(PitchDto | null)[]>('/home/pitches', { works })
}

/** A work a source finds close to another one. */
export interface CloseWorkDto {
  title: string
  imageUrl: string | null
  attributes: Record<string, unknown>
}

/** What is close to a work, best first; empty when no source knows or answers. */
export function fetchCloseWorks(work: { entityTypeId: string; title: string; sourceIds: Record<string, string> }): Promise<CloseWorkDto[]> {
  return post<CloseWorkDto[]>('/home/close-to', work)
}

export function listDismissedIdeas(): Promise<string[]> {
  return get<string[]>('/home/dismissed-ideas')
}

/** "Pas pour moi": this title is not proposed again to the account. */
export function dismissIdea(title: string): Promise<void> {
  return put<void>('/home/dismissed-ideas', { title })
}

export function takeIdeaBack(title: string): Promise<void> {
  return del<void>(`/home/dismissed-ideas${buildQuery({ title })}`)
}
