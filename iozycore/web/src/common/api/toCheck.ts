import { del, get } from './client'

/** A work typed by hand that nobody has confirmed yet. */
export interface WorkToCheck {
  id: string
  title: string
  entityTypeId: string
  attributes: Record<string, unknown>
  createdAt: string
  /** Why the language model doubts; null while it has not answered. */
  doubt: string | null
}

export function listWorksToCheck(): Promise<WorkToCheck[]> {
  return get<WorkToCheck[]>('/admin/works/to-check')
}

/** The work is right: it is no longer to check. */
export function confirmWork(id: string): Promise<void> {
  return del<void>(`/admin/works/${id}/to-check`)
}
