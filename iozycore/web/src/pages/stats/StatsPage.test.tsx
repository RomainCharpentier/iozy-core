/**
 * <b>A zero is never written in large type (A-28).</b> The page showed "0"
 * at display size for "Expériences cette année" and for each type with no copy:
 * a giant zero reads as a result, not as "nothing yet".
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { StatsPage } from './StatsPage'

const insights = vi.hoisted(() => ({ getStats: vi.fn(), getCollectionValue: vi.fn(), getTimeline: vi.fn() }))
vi.mock('@/common/api/insights', () => insights)
vi.mock('./CollectionTimelineSection', () => ({ CollectionTimelineSection: () => null }))
vi.mock('./CollectionValueSection', () => ({ CollectionValueSection: () => null }))

function enrobage({ children }: { children: ReactNode }) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return (
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>{children}</MemoryRouter>
    </QueryClientProvider>
  )
}

const type = (label: string, copies: number) => ({
  entityTypeCode: label,
  entityTypeLabel: label,
  entityCount: copies > 0 ? 2 : 0,
  activeOwnershipCount: copies,
  experienceCount: 0,
  averageRating: null,
})

describe('the statistics never write a zero in large type', () => {
  it('writes a word where a count is zero, and keeps the other counts', async () => {
    insights.getStats.mockResolvedValue({
      totalEntities: 8,
      totalActiveOwnerships: 24,
      wishlistCount: 3,
      experiencesThisYear: 0,
      byType: [type('Manga', 24), type('Jeu vidéo', 0)],
      topTags: [],
    })
    render(<StatsPage />, { wrapper: enrobage })

    expect(await screen.findByText('Aucune.')).toBeInTheDocument()
    expect(screen.getByText('Aucun exemplaire possédé.')).toBeInTheDocument()
    expect(screen.getAllByText('24').length).toBeGreaterThan(0)
    expect(screen.queryByText('0')).not.toBeInTheDocument()
  })

  it('puts a word in the flat block of an empty collection', async () => {
    insights.getStats.mockResolvedValue({
      totalEntities: 0,
      totalActiveOwnerships: 0,
      wishlistCount: 0,
      experiencesThisYear: 0,
      byType: [],
      topTags: [],
    })
    render(<StatsPage />, { wrapper: enrobage })

    expect(await screen.findByText('Rien encore.')).toBeInTheDocument()
    expect(screen.getByText('Aucun exemplaire possédé')).toBeInTheDocument()
    expect(screen.queryByText('0')).not.toBeInTheDocument()
  })
})
