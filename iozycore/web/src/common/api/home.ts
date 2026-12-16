import { get } from './client'

/** One recommended work, and why: the sentence of the model, or the owned work it is close to. */
export interface RecommendationDto {
  title: string
  entityTypeId: string
  imageUrl: string | null
  why: string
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
