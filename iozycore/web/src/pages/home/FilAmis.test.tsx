/** The friends on the home page: who did what and when, in words, and a column that folds. */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { ActivityTileDto } from '@/common/types/share'
import { gradientFor } from '@/common/theme/gradient'
import { FilAmis } from './FilAmis'
import { FriendsPage } from './FriendsPage'

const api = vi.hoisted(() => ({ getFriendsActivity: vi.fn() }))
vi.mock('@/common/api/friends', () => api)

function tile(over: Partial<ActivityTileDto> = {}): ActivityTileDto {
  return {
    who: { pseudo: 'lea', avatarVersion: null },
    entityId: 'e1',
    title: 'Berserk',
    coverImageUrl: null,
    kind: 'ADDED',
    rating: null,
    comment: null,
    day: '2026-12-14',
    ...over,
  }
}

function open(screenToShow = <FilAmis actif />) {
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter>{screenToShow}</MemoryRouter>
    </QueryClientProvider>,
  )
}

// The year is said only when it is not this one.
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-16T12:00:00Z') })
  vi.clearAllMocks()
  localStorage.clear()
})
afterEach(() => vi.useRealTimers())

it('says who did what, when, and what they thought of it', async () => {
  api.getFriendsActivity.mockResolvedValue([
    tile({ entityId: 'e2', title: 'Pluto', kind: 'FINISHED', rating: 9, comment: 'Dingue' }),
    tile(),
    tile({ entityId: 'e3', title: 'Catan', kind: 'RATED', comment: 'Encore', day: '2019-03-02' }),
  ])
  open()
  expect(await screen.findByRole('link', { name: /^Pluto lea a terminé · 14 déc\. 9 sur 10 Dingue$/ })).toHaveAttribute('href', '/entity/e2')
  expect(screen.getByRole('link', { name: /^Berserk lea a ajouté · 14 déc\.$/ })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: /^Catan lea a commenté · 2 mars 2019 Encore$/ })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Tout voir →' })).toHaveAttribute('href', '/friends')
  expect(api.getFriendsActivity).toHaveBeenCalledWith()
})

it('folds to a strip and opens again', async () => {
  api.getFriendsActivity.mockResolvedValue([tile()])
  open()
  fireEvent.click(await screen.findByRole('button', { name: 'Tes amis' }))
  expect(screen.queryByRole('link')).not.toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Tes amis', expanded: false }))
  expect(screen.getByRole('link', { name: /Berserk/ })).toBeInTheDocument()
})

it('is absent without news, says when they could not be read, and asks nothing for a visit', async () => {
  api.getFriendsActivity.mockResolvedValue([])
  const empty = open()
  await vi.waitFor(() => expect(api.getFriendsActivity).toHaveBeenCalledTimes(1))
  expect(screen.queryByRole('region')).not.toBeInTheDocument()
  empty.unmount()

  open(<FilAmis actif={false} />).unmount()
  expect(api.getFriendsActivity).toHaveBeenCalledTimes(1)

  api.getFriendsActivity.mockRejectedValue(new Error('503'))
  open()
  expect(await screen.findByRole('status')).toHaveTextContent('L’activité de tes amis n’a pas pu être chargée.')
})

it('has a page with all of it', async () => {
  api.getFriendsActivity.mockResolvedValue([tile()])
  open(<FriendsPage />)
  expect(await screen.findByRole('link', { name: /Berserk/ })).toBeInTheDocument()
  expect(api.getFriendsActivity).toHaveBeenCalledWith(true)
})

it('gives a work without a cover the gradient of its title, not a grey hole', async () => {
  api.getFriendsActivity.mockResolvedValue([tile({ title: 'Skull' })])
  open()
  const link = (await screen.findByText('Skull')).closest('a')!
  expect(link.querySelector('span')).toHaveStyle({ background: gradientFor('Skull') })
})

it('puts what several friends say of one work together', async () => {
  api.getFriendsActivity.mockResolvedValue([tile({ kind: 'RATED', rating: 9 }), tile({ entityId: 'e2', title: 'Pluto' }), tile({ who: { pseudo: 'sam', avatarVersion: null }, kind: 'RATED', rating: 6 })])
  open()
  expect(await screen.findByRole('link', { name: /^Berserk lea .* 9 sur 10 sam .* 6 sur 10$/ })).toBeInTheDocument()
  expect(screen.getAllByRole('link', { name: /Berserk|Pluto/ })).toHaveLength(2)
})
