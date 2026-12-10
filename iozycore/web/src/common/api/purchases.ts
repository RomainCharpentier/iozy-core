import { get, post } from './client'
import type { AcquiredDto, CollectionSpendingDto, ToBuyLineDto } from '@/common/types/api'

/** The one list of what to buy: soonest release first, then the work closest to complete. */
export function listToBuy(): Promise<ToBuyLineDto[]> {
  return get<ToBuyLineDto[]>('/purchases/to-buy')
}

/** What the copies owned today cost ("Déjà payé pour ta collection"). */
export function fetchCollectionSpending(): Promise<CollectionSpendingDto> {
  return get<CollectionSpendingDto>('/purchases/collection')
}

/** "Je l'ai" on one element of a work: one new copy, bought today, no price. 409 when already owned. */
export function acquireElement(entityId: string, elementKey: string): Promise<AcquiredDto> {
  return post<AcquiredDto>('/purchases/acquire', { entityId, elementKey })
}
