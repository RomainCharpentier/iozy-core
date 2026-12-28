/** The grid of the page counts one edition, the shelf under it can show another: each gesture is for its own. */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { expect, it, vi } from 'vitest'
import { PleinCadreProvider } from '@/common/components/pleinCadre/PleinCadre'
import { edition, oeuvre, tome, typeDeCollection } from '@/test/fixtures'
import { EntityDetailPage } from './EntityDetailPage'

const MANGA = typeDeCollection('MANGA', 'Manga')
const BERSERK = oeuvre({ titre: 'Berserk', typeId: MANGA.id, tomes: [tome(1, { edition: 'Deluxe' })] })
const MISSING = {
  key: 'volume-3', label: 'Tome 3', number: 3, coverImageUrl: null, state: 'MISSING', releaseDate: null, variantId: null,
  ownershipId: null, countedAsMissing: true, optional: false, linkedEntityId: null,
}

const server = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }))
vi.mock('@/common/api/client', async (original) => ({ ...(await original<object>()), ...server }))
vi.mock('@/common/hooks/useAuth', () => ({ useAuth: () => ({ compte: { admin: false }, estInvite: false }) }))

it('wishes a volume of the grid in the edition the grid counts', async () => {
  const answers: [string, unknown][] = [
    ['/entity-types', [MANGA]],
    ['/insights/progress/berserk', {
      entityId: 'berserk', title: 'Berserk', dominantEdition: null, ownedVolumeCount: 3,
      editions: [edition({ nom: 'Deluxe', possedes: [1], total: 10 }), edition({ nom: 'Glénat', possedes: [1, 2], total: 42 })],
    }],
    ['/works/berserk', {
      entityId: 'berserk', entityTypeId: MANGA.id, title: 'Berserk', coverImageUrl: null, collectorStatus: 'ONGOING',
      ownedCount: 2, totalCount: 42, missingCount: 1, totalKnown: true, elements: [MISSING], nextRelease: null,
      lastMovedAt: null, collectorStatusChosen: true, elementsSource: null,
    }],
    ['/entities/berserk', BERSERK],
  ]
  server.get.mockImplementation((path: string) => Promise.resolve(answers.find(([start]) => path === start)?.[1] ?? []))
  server.post.mockResolvedValue({ id: 'w', entityId: 'berserk', variantId: 'v3', addedAt: '2026-12-28' })
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter initialEntries={['/entity/berserk']}>
        <PleinCadreProvider>
          <Routes>
            <Route path="/entity/:id" element={<EntityDetailPage />} />
          </Routes>
        </PleinCadreProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  )

  const grid = within(await screen.findByRole('list', { name: 'Éléments de l’œuvre' }))
  await userEvent.click(grid.getByRole('button', { name: 'Tome 3, manquant' }))
  await userEvent.click(grid.getByRole('button', { name: 'Je veux le tome 3' }))

  await waitFor(() =>
    expect(server.post).toHaveBeenCalledWith('/wishlist', expect.objectContaining({ volumeNumber: 3, edition: 'Glénat' })),
  )
})
