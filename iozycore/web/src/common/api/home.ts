import { buildQuery, del, get, put } from './client'

/** One recommended work, and why: the sentence of the model, or the owned work it is close to. */
export interface RecommendationDto {
  title: string
  entityTypeId: string
  imageUrl: string | null
  why: string
  /** What its source says: author, number of volumes, source ids. */
  attributes: Record<string, unknown>
}

export interface RecommendationsDto {
  items: RecommendationDto[]
  /** false: the catalog sources made the list alone. */
  ai: boolean
  note: string | null
}

/** Works the account does not own and may like. Slow (a model, then the catalog sources): call it sparingly. */
export function fetchRecommendations(): Promise<RecommendationsDto> {
  return get<RecommendationsDto>('/home/recommendations')
}

/** "Pas pour moi": this title is not proposed again to the account. */
export function dismissIdea(title: string): Promise<void> {
  return put<void>('/home/dismissed-ideas', { title })
}

export function takeIdeaBack(title: string): Promise<void> {
  return del<void>(`/home/dismissed-ideas${buildQuery({ title })}`)
}
