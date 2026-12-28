/** A title no source knows: what the person types goes with the add, and the server is told it was typed. */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, expect, it, vi } from 'vitest'
import { PleinCadreProvider } from '@/common/components/pleinCadre/PleinCadre'
import { queryKeys } from '@/common/lib/queryKeys'
import { typeDeCollection } from '@/test/fixtures'
import { ApercuOeuvrePage } from './ApercuOeuvrePage'

const entities = vi.hoisted(() => ({ searchEntities: vi.fn(), quickAdd: vi.fn() }))
vi.mock('@/common/api/entities', () => entities)
const metadata = vi.hoisted(() => ({ searchMetadata: vi.fn(), detailsOeuvre: vi.fn(), searchVolumes: vi.fn() }))
vi.mock('@/common/api/metadata', () => metadata)
const GAME = typeDeCollection('VIDEO_GAME', 'Jeu vidéo')
const MANGA = typeDeCollection('MANGA', 'Manga')
vi.mock('@/common/api/entityTypes', () => ({ listEntityTypes: () => Promise.resolve([GAME, MANGA]) }))
vi.mock('@/common/hooks/useAuth', () => ({ useAuth: () => ({ compte: { admin: true }, estInvite: false }) }))

beforeEach(() => {
  vi.clearAllMocks()
  entities.searchEntities.mockResolvedValue([])
  entities.quickAdd.mockResolvedValue({ entityId: 'x' })
})

function open(typeId: string, title: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  // The Catalogue has just searched this title: another work, which is not the one typed.
  client.setQueryData(queryKeys.metadata.search(typeId, title), [
    { externalId: '1', source: 'IGDB', title, imageUrl: null, mediaType: 'Game', startYear: 2026, attributes: { igdbId: '1' } },
  ])
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[`/apercu?type=${typeId}&titre=${title}&manuel=1`]}>
        <PleinCadreProvider>
          <ApercuOeuvrePage />
        </PleinCadreProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

it('adds a work typed by hand with its date and its image, and asks no source', async () => {
  open(GAME.id, 'Terranigma')
  fireEvent.change(await screen.findByLabelText('Date de sortie'), { target: { value: '1995-10-20' } })
  await userEvent.type(screen.getByLabelText('Adresse de l’image'), 'https://images.example/t.jpg')
  await userEvent.click(await screen.findByRole('button', { name: 'Ajouter à ma collection' }))

  await waitFor(() =>
    expect(entities.quickAdd).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Terranigma',
        byHand: true,
        attributes: { releaseDate: '1995-10-20', coverImageUrl: 'https://images.example/t.jpg' },
      }),
    ),
  )
  expect(metadata.searchMetadata).not.toHaveBeenCalled()
})

it('asks the volume of a manga typed by hand, and never offers those of a namesake', async () => {
  open(MANGA.id, 'Doubt')
  await userEvent.type(await screen.findByLabelText('Tome n°'), '3')
  await userEvent.click(screen.getByRole('button', { name: 'Ajouter' }))

  await waitFor(() =>
    expect(entities.quickAdd).toHaveBeenCalledWith(expect.objectContaining({ title: 'Doubt', volumeNumber: 3, byHand: true })),
  )
  expect(metadata.searchVolumes).not.toHaveBeenCalled()
})

it('sends again only the volumes that were not saved', async () => {
  open(MANGA.id, 'Doubt')
  const number = await screen.findByLabelText('Tome n°')
  await userEvent.type(number, '3')
  await userEvent.click(screen.getByRole('button', { name: 'Ajouter ce tome à la liste' }))
  await userEvent.type(number, '4')
  entities.quickAdd.mockResolvedValueOnce({ entityId: 'x' }).mockRejectedValueOnce(new Error('Le serveur ne répond pas'))
  // The first volume created the work: reading it now would leave for its page, with the rest of the list lost.
  entities.searchEntities.mockResolvedValue([{ id: 'x', entityTypeId: MANGA.id, title: 'Doubt' }])
  await userEvent.click(screen.getByRole('button', { name: 'Ajouter 2 tomes' }))
  await screen.findByText('Le serveur ne répond pas')

  await userEvent.click(screen.getByRole('button', { name: 'Ajouter' }))

  await waitFor(() => expect(entities.quickAdd.mock.calls.map(([v]) => v.volumeNumber)).toEqual([3, 4, 4]))
})

it.each(['0', '1.5'])('refuses the volume number %s and says why', async (typed) => {
  open(MANGA.id, 'Doubt')
  await userEvent.type(await screen.findByLabelText('Tome n°'), typed)

  expect(screen.getByRole('button', { name: 'Ajouter' })).toBeDisabled()
  expect(screen.getByRole('alert')).toHaveTextContent('Un numéro entier, à partir de 1')
})
