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

export type CatalogueQuestion = 'IDENTITY' | 'FRENCH_TITLE' | 'IMAGE' | 'COPY' | 'TOTAL' | 'CODE'

/** What every work of a category must answer, and the works that do not. */
export interface CategoryCheck {
  entityTypeId: string
  works: number
  /** A question that makes no sense for the category is left out. */
  answers: {
    question: CatalogueQuestion
    asked: number
    /** frenchTitle: the name it bears in France, when it is not the one shown. */
    weak: { id: string; title: string; frenchTitle: string | null }[]
  }[]
}

export function readCatalogueCheck(): Promise<CategoryCheck[]> {
  return get<CategoryCheck[]>('/admin/works/check')
}

/** The work is right: it is no longer to check. */
export function confirmWork(id: string): Promise<void> {
  return del<void>(`/admin/works/${id}/to-check`)
}
