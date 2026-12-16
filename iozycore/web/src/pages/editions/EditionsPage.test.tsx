/** "Renseigner les prix neufs" leads here: the editions without a price are said, and come first. */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { expect, it, vi } from 'vitest'
import type { MangaEditionDto } from '@/common/types/purchaseAnalysis'
import { EditionsPage } from './EditionsPage'

const api = vi.hoisted(() => ({ listAllEditions: vi.fn(), deleteEdition: vi.fn(), listMarketObservations: vi.fn(), deleteMarketObservation: vi.fn() }))
vi.mock('@/common/api/purchaseAnalysis', () => api)
vi.mock('@/common/hooks/useAuth', () => ({ useAuth: () => ({ compte: { admin: true } }) }))

const edition = (partial: Partial<MangaEditionDto>): MangaEditionDto => ({
  id: '1', entityId: null, seriesTitle: 'Akira', editionName: 'Standard', tier: 'STANDARD', publisher: null, totalVolumes: 6,
  retailPriceNewPerVolume: null, outOfPrint: false, betterEditionAnnounced: false, betterEditionNote: null, languageCode: 'fr',
  createdAt: '', updatedAt: '', ...partial,
})

it('puts the editions without a new price first, and shows the price of the others', async () => {
  api.listMarketObservations.mockResolvedValue([])
  api.listAllEditions.mockResolvedValue([
    edition({ id: '1', seriesTitle: 'Akira', editionName: 'Couleur', retailPriceNewPerVolume: 14.95 }),
    edition({ id: '2', seriesTitle: 'Monster', editionName: 'Deluxe', retailPriceNewPerVolume: 15 }),
    edition({ id: '3', seriesTitle: 'Monster', editionName: 'Standard', retailPriceNewPerVolume: null }),
  ])
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <EditionsPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
  expect(await screen.findByText(/14,95\s€\/tome neuf/)).toBeInTheDocument()
  expect(screen.getAllByText(/Prix neuf inconnu/)).toHaveLength(1)
  expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual(['Monster', 'Akira'])
  expect(screen.getAllByRole('button', { name: /^Supprimer l'édition/ }).map((b) => b.getAttribute('aria-label'))).toEqual([
    "Supprimer l'édition Standard", "Supprimer l'édition Deluxe", "Supprimer l'édition Couleur",
  ])
})
