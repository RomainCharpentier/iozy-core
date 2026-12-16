import { get, post } from './client'

/** A work and what hangs on it, all the accounts together: what a merge moves. */
export interface WeighedWork {
  id: string
  title: string
  entityTypeId: string
  attributes: Record<string, unknown>
  volumes: number
  ownerships: number
  experiences: number
  wishes: number
}

export interface DuplicatePair {
  kept: WeighedWork
  absorbed: WeighedWork
}

export function listDuplicates(): Promise<DuplicatePair[]> {
  return get<DuplicatePair[]>('/admin/works/duplicates')
}

export function weighWork(id: string): Promise<WeighedWork> {
  return get<WeighedWork>(`/admin/works/${id}`)
}

/** Everything that hangs on `absorbedId` goes to `keptId`, then the page disappears. Final. */
export function mergeWorks(keptId: string, absorbedId: string): Promise<void> {
  return post<void>(`/admin/works/${keptId}/merge`, { absorbedId })
}
