/** A merge has no way back: the page that stays is the one the screen names, and nothing goes on the first click. */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, expect, it, vi } from 'vitest'
import { oeuvre } from '@/test/fixtures'
import type { WeighedWork } from '@/common/api/duplicates'
import { DuplicatesPage } from './DuplicatesPage'

const api = vi.hoisted(() => ({ listDuplicates: vi.fn(), weighWork: vi.fn(), mergeWorks: vi.fn() }))
vi.mock('@/common/api/duplicates', () => api)
const entities = vi.hoisted(() => ({ searchEntities: vi.fn() }))
vi.mock('@/common/api/entities', () => entities)
vi.mock('@/common/hooks/useAuth', () => ({ useAuth: () => ({ compte: { admin: true } }) }))

const work = (id: string, title: string, over: Partial<WeighedWork> = {}): WeighedWork => ({
  id, title, entityTypeId: 'manga', attributes: {}, volumes: 0, ownerships: 0, experiences: 0, wishes: 0, ...over,
})

beforeEach(() => {
  vi.clearAllMocks()
  api.mergeWorks.mockResolvedValue(undefined)
})

function open() {
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter>
        <DuplicatesPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

it('merges into the page that was chosen, after a confirmation that names both', async () => {
  api.listDuplicates.mockResolvedValue([
    { kept: work('a', 'Monster', { ownerships: 3, volumes: 9 }), absorbed: work('b', 'Monster VO', { experiences: 1, attributes: { mangaka: 'Naoki Urasawa', startYear: 1994 } }) },
  ])
  open()
  expect(await screen.findByRole('radio', { name: 'Garder Monster, 9 tomes · 3 exemplaires' })).toBeChecked()
  await userEvent.click(screen.getByRole('radio', { name: 'Garder Monster VO, Naoki Urasawa · 1994, 1 note' }))
  await userEvent.click(screen.getByRole('button', { name: 'Fusionner' }))
  expect(screen.getByText(/Fusionner « Monster » \(9 tomes · 3 exemplaires\) dans « Monster VO » \(1 note\)/)).toBeInTheDocument()
  expect(api.mergeWorks).not.toHaveBeenCalled()
  await userEvent.click(screen.getByRole('button', { name: 'Confirmer la fusion' }))
  expect(api.mergeWorks).toHaveBeenCalledWith('b', 'a')
})

it('changing the page to keep takes the confirmation back', async () => {
  api.listDuplicates.mockResolvedValue([{ kept: work('a', 'Monster'), absorbed: work('b', 'Monster VO') }])
  open()
  await userEvent.click(await screen.findByRole('button', { name: 'Fusionner' }))
  await userEvent.click(screen.getByRole('radio', { name: /Garder Monster VO/ }))
  expect(screen.queryByRole('button', { name: 'Confirmer la fusion' })).not.toBeInTheDocument()
})

it('a pair picked by hand stays in one category', async () => {
  api.listDuplicates.mockResolvedValue([])
  api.weighWork.mockImplementation((id: string) => Promise.resolve(work(id, id === 'a' ? 'Monster' : 'Le Monstre')))
  entities.searchEntities.mockResolvedValue([
    { ...oeuvre({ titre: 'Monster' }), id: 'a' },
    { ...oeuvre({ titre: 'Le Monstre' }), id: 'b' },
  ])
  open()
  expect(await screen.findByText('Aucun doublon repéré')).toBeInTheDocument()
  await userEvent.type(screen.getByRole('searchbox', { name: 'Première œuvre' }), 'mons')
  await userEvent.click(await screen.findByRole('button', { name: 'Monster' }))
  await userEvent.type(await screen.findByRole('searchbox', { name: 'Deuxième œuvre' }), 'mons')
  await userEvent.click(await screen.findByRole('button', { name: 'Le Monstre' }))
  await waitFor(() => expect(screen.getAllByRole('radio')).toHaveLength(2))
  expect(entities.searchEntities).toHaveBeenLastCalledWith({ q: 'mons', entityTypeId: 'manga' })
})
