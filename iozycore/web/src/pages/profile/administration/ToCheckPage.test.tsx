/** The administrator reads the doubt and settles in one click, or corrects: only what changed is written. */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, expect, it, vi } from 'vitest'
import { oeuvre, typeDeCollection } from '@/test/fixtures'
import { ToCheckPage } from './ToCheckPage'

const api = vi.hoisted(() => ({ listWorksToCheck: vi.fn(), confirmWork: vi.fn() }))
vi.mock('@/common/api/toCheck', () => api)
const entities = vi.hoisted(() => ({
  searchEntities: vi.fn(),
  renameEntity: vi.fn(),
  mergeEntityAttributes: vi.fn(),
  removeEntityAttribute: vi.fn(),
}))
vi.mock('@/common/api/entities', () => entities)
vi.mock('@/common/api/entityTypes', () => ({ listEntityTypes: () => Promise.resolve([typeDeCollection('MANGA', 'Manga')]) }))
vi.mock('@/common/hooks/useAuth', () => ({ useAuth: () => ({ compte: { admin: true } }) }))

beforeEach(() => {
  vi.clearAllMocks()
  api.confirmWork.mockResolvedValue(undefined)
  entities.mergeEntityAttributes.mockResolvedValue(undefined)
})

function open() {
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter>
        <ToCheckPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

it('says why the model doubts, that it has not answered, and takes a confirmed work away', async () => {
  const entityTypeId = typeDeCollection('MANGA', 'Manga').id
  const doubtful = { id: 'a', title: 'Sanctuari', entityTypeId, attributes: { releaseDate: '1990-06-01' }, createdAt: '', doubt: 'Titre inconnu.' }
  const waiting = { ...doubtful, id: 'b', title: 'Akira', attributes: {}, doubt: null }
  api.listWorksToCheck.mockResolvedValueOnce([doubtful, waiting]).mockResolvedValue([waiting])
  open()

  expect(await screen.findByText('Titre inconnu.')).toBeInTheDocument()
  expect(await screen.findByText(/^Manga · .*1990/)).toBeInTheDocument()
  expect(screen.getByText('L’IA n’a pas encore répondu')).toBeInTheDocument()

  await userEvent.click(screen.getByRole('button', { name: 'Valider Sanctuari' }))
  expect(api.confirmWork).toHaveBeenCalledWith('a')
  await waitFor(() => expect(screen.queryByText('Sanctuari')).not.toBeInTheDocument())
})

it('writes only what was corrected, and a corrected work is confirmed', async () => {
  const work = { id: 'a', title: 'Sanctuari', entityTypeId: 'x', attributes: { releaseDate: '1990-06' }, createdAt: '', doubt: 'Titre inconnu.' }
  api.listWorksToCheck.mockResolvedValue([work])
  open()
  await userEvent.click(await screen.findByRole('button', { name: 'Corriger Sanctuari' }))
  const title = screen.getByLabelText('Titre')
  await userEvent.clear(title)
  await userEvent.type(title, 'Sanctuary')
  await userEvent.click(screen.getByRole('button', { name: 'Enregistrer et valider' }))

  await waitFor(() => expect(api.confirmWork).toHaveBeenCalledWith('a'))
  expect(entities.renameEntity).toHaveBeenCalledWith('a', 'Sanctuary')
  // "1990-06" does not show in a day field: it must not be lost for that.
  expect(entities.mergeEntityAttributes).not.toHaveBeenCalled()
  expect(entities.removeEntityAttribute).not.toHaveBeenCalled()
})

it('corrects any other work, found by its title', async () => {
  api.listWorksToCheck.mockResolvedValue([])
  entities.searchEntities.mockResolvedValue([{ ...oeuvre({ titre: 'Monster' }), id: 'm', attributes: { coverImageUrl: 'https://a.example/1.jpg' } }])
  open()
  await userEvent.type(screen.getByRole('searchbox', { name: 'Titre de l’œuvre' }), 'mons')
  await userEvent.click(await screen.findByRole('button', { name: 'Monster' }))
  await userEvent.clear(screen.getByLabelText('Adresse de l’image'))
  await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }))

  await waitFor(() => expect(entities.removeEntityAttribute).toHaveBeenCalledWith('m', 'coverImageUrl'))
  expect(entities.renameEntity).not.toHaveBeenCalled()
  expect(api.confirmWork).not.toHaveBeenCalled()
})
