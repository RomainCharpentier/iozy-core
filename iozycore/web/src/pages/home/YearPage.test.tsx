/** The year page: only known figures, what one preferred, what came in month by month, the other years. */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { YearlyRecapDto } from '@/common/types/api'
import { possession } from '@/test/fixtures'
import { YearPage } from './YearPage'

const api = vi.hoisted(() => ({ getYearlyRecap: vi.fn() }))
vi.mock('@/common/api/insights', () => api)
const owned = vi.hoisted(() => ({ listAllOwnerships: vi.fn() }))
vi.mock('@/common/api/ownerships', () => owned)
vi.mock('@/common/api/entityTypes', () => ({ listEntityTypes: () => Promise.resolve([]) }))

const recap: YearlyRecapDto = {
  year: 2025,
  acquisitionsCount: 13,
  acquisitionsByType: [
    { entityTypeLabel: 'Manga', count: 12 },
    { entityTypeLabel: 'Jeu vidéo', count: 1 },
  ],
  seriesStartedCount: 1,
  ratedCount: 2,
  averageRating: 8.5,
  works: [
    { entityId: 'm', entityTypeId: 't', title: 'Monster', coverImageUrl: null, count: 12 },
    { entityId: 'h', entityTypeId: 't', title: 'Hades', coverImageUrl: null, count: 1 },
  ],
  favorites: [{ entityId: 'm', entityTypeId: 't', title: 'Monster', coverImageUrl: null, rating: 10, comment: 'Un thriller parfait.' }],
  availableYears: [2026, 2025, 2023],
}
const empty = { ...recap, year: 2026, acquisitionsCount: 0, acquisitionsByType: [], seriesStartedCount: 0, ratedCount: 0, averageRating: null, works: [], favorites: [] }

function open(at: string) {
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter initialEntries={[at]}>
        <Routes>
          <Route path="/year/:year" element={<YearPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 16) })
  vi.clearAllMocks()
  const came = (entityId: string, acquiredAt: string) => ({ ...possession({ entityId }), acquiredAt })
  owned.listAllOwnerships.mockResolvedValue([
    ...Array.from({ length: 7 }, () => came('m', '2025-06-02')),
    ...Array.from({ length: 5 }, () => came('m', '2025-05-30')),
    came('h', '2025-05-01'),
    came('m', '2024-06-01'),
  ])
})
afterEach(() => vi.useRealTimers())

it('shows the figures, what came in, what was preferred, and leads to the years around', async () => {
  api.getYearlyRecap.mockResolvedValue(recap)
  open('/year/2025')
  expect(await screen.findByText('objets arrivés')).toBeInTheDocument()
  expect(screen.getByText('nouveau titre')).toBeInTheDocument()
  expect(screen.getByText('★ 8,5')).toBeInTheDocument()
  expect(await screen.findByRole('link', { name: 'Monster, 7 objets' })).toHaveAttribute('href', '/entity/m')
  expect(screen.getAllByRole('region').map((month) => month.getAttribute('aria-label'))).toEqual(['Ce que tu as préféré', 'Juin', 'Mai'])
  expect(within(screen.getByRole('region', { name: 'Mai' })).getAllByRole('link').map((link) => link.getAttribute('aria-label'))).toEqual(['Monster, 5 objets', 'Hades'])
  expect(screen.getByRole('region', { name: 'Ce que tu as préféré' })).toHaveTextContent('10 sur 10 Monster « Un thriller parfait. »')
  expect(screen.getByRole('link', { name: '2023' })).toHaveAttribute('href', '/year/2023')
  expect(screen.getByRole('link', { name: '2026' })).toHaveAttribute('href', '/year/2026')
  expect(api.getYearlyRecap).toHaveBeenCalledWith(2025)
})

it('still shows what came in when the dates cannot be read', async () => {
  api.getYearlyRecap.mockResolvedValue(recap)
  owned.listAllOwnerships.mockRejectedValue(new Error('503'))
  open('/year/2025')
  expect(await screen.findByRole('link', { name: 'Monster, 12 objets' })).toBeInTheDocument()
  expect(screen.getByText(/Les mois n’ont pas pu être chargés/)).toBeInTheDocument()
})

it('gives no average nobody gave, no picture of an empty year, and no year to come', async () => {
  api.getYearlyRecap.mockResolvedValue(empty)
  open('/year/2026')
  expect(await screen.findByText('objet arrivé')).toBeInTheDocument()
  expect(screen.queryByText(/★/)).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Enregistrer l’image' })).not.toBeInTheDocument()
  expect(screen.getAllByRole('link').map((link) => link.textContent)).toEqual(['2025'])
})
