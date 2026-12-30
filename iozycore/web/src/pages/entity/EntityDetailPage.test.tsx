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
const BERSERK = {
  ...oeuvre({ titre: 'Berserk', typeId: MANGA.id, tomes: [tome(1, { edition: 'Deluxe' })] }),
  attributes: { mangaka: 'Kentaro Miura' },
}
const MISSING = {
  key: 'volume-3', label: 'Tome 3', number: 3, coverImageUrl: null, state: 'MISSING', releaseDate: null, variantId: null,
  ownershipId: null, countedAsMissing: true, optional: false, linkedEntityId: null,
}

const server = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), put: vi.fn() }))
vi.mock('@/common/api/client', async (original) => ({ ...(await original<object>()), ...server }))
vi.mock('@/common/hooks/useAuth', () => ({ useAuth: () => ({ compte: { admin: false }, estInvite: false }) }))

function show(totalCount = 42) {
  const answers: [string, unknown][] = [
    ['/entity-types', [MANGA]],
    ['/insights/progress/berserk', {
      entityId: 'berserk', title: 'Berserk', dominantEdition: null, ownedVolumeCount: 3,
      editions: [edition({ nom: 'Deluxe', possedes: [1], total: 10 }), edition({ nom: 'Glénat', possedes: [1, 2], total: 42 })],
    }],
    ['/works/berserk', {
      entityId: 'berserk', entityTypeId: MANGA.id, title: 'Berserk', coverImageUrl: null, collectorStatus: 'ONGOING',
      ownedCount: 2, totalCount, missingCount: 1, totalKnown: true, elements: [MISSING], nextRelease: null,
      lastMovedAt: null, collectorStatusChosen: true, elementsSource: null,
      editions: ['Glénat', 'Deluxe', 'Édition Prestige'], edition: 'Glénat',
    }],
    ['/works/berserk?edition=%C3%89dition%20Prestige', {
      entityId: 'berserk', entityTypeId: MANGA.id, title: 'Berserk', coverImageUrl: null, collectorStatus: 'ONGOING',
      ownedCount: 0, totalCount: null, missingCount: 1, totalKnown: false, elements: [MISSING], nextRelease: null,
      lastMovedAt: null, collectorStatusChosen: true, elementsSource: null,
      editions: ['Glénat', 'Deluxe', 'Édition Prestige'], edition: 'Édition Prestige',
    }],
    ['/entities/berserk', BERSERK],
    ['/works/berserk/liked-with', [{ title: 'Vinland Saga', imageUrl: null, reason: '', attributes: {} }]],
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
}

it('wishes a volume of the grid in the edition the grid counts', async () => {
  show()

  const grid = within(await screen.findByRole('list', { name: 'Éléments de l’œuvre' }))
  await userEvent.click(grid.getByRole('button', { name: 'Tome 3, manquant' }))
  await userEvent.click(screen.getByRole('button', { name: 'Je le veux' }))

  await waitFor(() =>
    expect(server.post).toHaveBeenCalledWith('/wishlist', expect.objectContaining({ volumeNumber: 3, edition: 'Glénat' })),
  )
})

it('shows another edition, and wishes a volume in that one', async () => {
  show()
  const editions = within(await screen.findByRole('group', { name: 'Éditions' }))
  expect(editions.getByRole('button', { name: 'Glénat' })).toHaveAttribute('aria-pressed', 'true')

  await userEvent.click(editions.getByRole('button', { name: 'Prestige' }))
  expect(await screen.findByText('0 possédé, total inconnu')).toBeInTheDocument()
  expect(editions.getByRole('button', { name: 'Prestige' })).toHaveAttribute('aria-pressed', 'true')
  await userEvent.click(screen.getByRole('button', { name: 'Je le veux' }))

  await waitFor(() =>
    expect(server.post).toHaveBeenCalledWith('/wishlist', expect.objectContaining({ volumeNumber: 3, edition: 'Édition Prestige' })),
  )
})

it('corrects the total of the edition, not the count of the page', async () => {
  // 43: the 42 volumes of the edition, and the whole series wished.
  show(43)
  await userEvent.click(await screen.findByRole('button', { name: 'Notes, tags et outils' }))
  await userEvent.click(await screen.findByRole('button', { name: 'Corriger le total' }))

  expect(screen.getByRole('spinbutton', { name: 'Total de l’édition' })).toHaveValue(42)
})

it('looks for the cover of an added volume with the author of the work', async () => {
  show()
  server.post.mockResolvedValue({ entityId: 'berserk', variantId: 'v3', ownershipId: 'o3' })
  const grid = within(await screen.findByRole('list', { name: 'Éléments de l’œuvre' }))
  await userEvent.click(grid.getByRole('button', { name: 'Tome 3, manquant' }))
  await userEvent.click(screen.getByRole('button', { name: 'J’ai le 3' }))

  await waitFor(() => expect(server.get.mock.calls.some(([path]) => String(path).includes('Kentaro'))).toBe(true))
})

it('proposes what the readers of the work also like, and wishes its first volume', async () => {
  show()
  await userEvent.click(await screen.findByRole('button', { name: 'Je veux Vinland Saga' }))

  await waitFor(() =>
    expect(server.post).toHaveBeenCalledWith('/wishlist', expect.objectContaining({ title: 'Vinland Saga', volumeNumber: 1, entityTypeId: MANGA.id })),
  )
})

it('puts a series on pause from the side panel', async () => {
  show()
  server.put.mockResolvedValue({ status: 'PAUSED' })
  await userEvent.click(await screen.findByRole('button', { name: 'Notes, tags et outils' }))
  await userEvent.click(await screen.findByRole('button', { name: 'Mettre en pause' }))

  await waitFor(() => expect(server.put).toHaveBeenCalledWith('/works/berserk/collector-status', { status: 'PAUSED' }))
})
