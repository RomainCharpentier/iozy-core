/** The notes on the page of a work: one's own first, then what friends opened. */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, expect, it, vi } from 'vitest'
import type { ExperienceResponse } from '@/common/types/api'
import { NotesFiche } from './NotesFiche'

const friends = vi.hoisted(() => ({ listFriendsComments: vi.fn() }))
vi.mock('@/common/api/friends', () => friends)
vi.mock('@/common/hooks/useAuth', () => ({ useAuth: () => ({ compte: { pseudo: 'romain', avatarVersion: null } }) }))

beforeEach(() => {
  friends.listFriendsComments.mockReset().mockResolvedValue([])
})

function mine(patch: Partial<ExperienceResponse>): ExperienceResponse {
  return { id: patch.occurredAt ?? 'x', entityId: 'e1', variantId: null, experienceType: 'READ', occurredAt: '2026-01-02', rating: null, comment: null, shared: false, ...patch }
}

function show(experiences: ExperienceResponse[]) {
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter>
        <NotesFiche entityId="e1" experiences={experiences} variants={[]} />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

it('shows my notes without any friend, the newest first, and not a reading with nothing to say', async () => {
  show([
    mine({ occurredAt: '2025-03-01', rating: 6 }),
    mine({ occurredAt: '2026-02-01', comment: 'Relu', shared: true }),
    mine({ occurredAt: '2026-03-01', experienceType: 'IN_PROGRESS' }),
  ])
  const rows = within(screen.getByRole('region', { name: 'Notes et commentaires' })).getAllByRole('listitem')
  expect(rows).toHaveLength(2)
  expect(rows[0]).toHaveTextContent(/Toi.*Lu.*Relu/)
  expect(within(rows[0]).getByRole('img', { name: 'Visible par mes amis' })).toBeInTheDocument()
  expect(rows[1]).toHaveTextContent('6/10')
  expect(within(rows[1]).queryByRole('img')).toBeNull()
})

it('puts mine before those of friends', async () => {
  friends.listFriendsComments.mockResolvedValue([{ who: { pseudo: 'lea', avatarVersion: null }, variantId: null, rating: 9, comment: 'Dingue' }])
  show([mine({ rating: 6 })])
  expect(await screen.findByText('Dingue')).toBeInTheDocument()
  expect(screen.getAllByRole('listitem').map((row) => row.textContent)).toEqual([expect.stringContaining('Toi'), expect.stringContaining('lea')])
})

it('keeps mine when those of friends do not load, and says so', async () => {
  friends.listFriendsComments.mockRejectedValue(new Error('down'))
  show([mine({ rating: 6 })])
  expect(await screen.findByRole('status')).toHaveTextContent('Les commentaires de tes amis n’ont pas pu être chargés.')
  expect(screen.getByText('6/10')).toBeInTheDocument()
})

it('is not there while nobody said anything', async () => {
  const { container } = show([mine({})])
  await waitFor(() => expect(friends.listFriendsComments).toHaveBeenCalled())
  expect(container).toBeEmptyDOMElement()
})
