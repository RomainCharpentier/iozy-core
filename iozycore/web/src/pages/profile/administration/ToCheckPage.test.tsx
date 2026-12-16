/** A work typed by hand: the administrator reads the doubt, and settles in one click. */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { expect, it, vi } from 'vitest'
import { typeDeCollection } from '@/test/fixtures'
import { ToCheckPage } from './ToCheckPage'

const api = vi.hoisted(() => ({ listWorksToCheck: vi.fn(), confirmWork: vi.fn() }))
vi.mock('@/common/api/toCheck', () => api)
vi.mock('@/common/api/entityTypes', () => ({ listEntityTypes: () => Promise.resolve([typeDeCollection('MANGA', 'Manga')]) }))
vi.mock('@/common/hooks/useAuth', () => ({ useAuth: () => ({ compte: { admin: true } }) }))

it('says why the model doubts, that it has not answered, and takes a confirmed work away', async () => {
  const entityTypeId = typeDeCollection('MANGA', 'Manga').id
  const doubtful = { id: 'a', title: 'Sanctuari', entityTypeId, attributes: { releaseDate: '1990-06-01' }, createdAt: '', doubt: 'Titre inconnu.' }
  const waiting = { ...doubtful, id: 'b', title: 'Akira', attributes: {}, doubt: null }
  api.listWorksToCheck.mockResolvedValueOnce([doubtful, waiting]).mockResolvedValue([waiting])
  api.confirmWork.mockResolvedValue(undefined)
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter>
        <ToCheckPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )

  expect(await screen.findByText('Titre inconnu.')).toBeInTheDocument()
  expect(await screen.findByText(/^Manga · .*1990/)).toBeInTheDocument()
  expect(screen.getByText('L’IA n’a pas encore répondu')).toBeInTheDocument()

  await userEvent.click(screen.getByRole('button', { name: 'Valider Sanctuari' }))
  expect(api.confirmWork).toHaveBeenCalledWith('a')
  await waitFor(() => expect(screen.queryByText('Sanctuari')).not.toBeInTheDocument())
})
