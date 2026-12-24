/**
 * <b>Tags are set by an administrator only.</b> "Ajouter un tag" was offered to
 * every account and opened a panel with nothing to do in it.
 *
 * <b>A rank given on the work page reaches the Classement view.</b> The page
 * only refreshed its own summary: the board, still fresh in the cache, kept
 * the work under "à classer".
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { TagDto } from '@/common/types/api'
import { beforeEach, expect, it, vi } from 'vitest'
import { queryKeys } from '@/common/lib/queryKeys'
import { BasFiche } from './BasFiche'

const tierLists = vi.hoisted(() => ({ setGeneralRank: vi.fn() }))
vi.mock('@/common/api/tierLists', () => tierLists)

const auth = vi.hoisted(() => ({ useAuth: vi.fn() }))
vi.mock('@/common/hooks/useAuth', () => auth)

beforeEach(() => auth.useAuth.mockReturnValue({ compte: { admin: false } }))

const SEINEN = { id: 't1', label: 'seinen' } as TagDto

function show(tagIds: string[] = [], queryClient = new QueryClient()) {
  render(
    <QueryClientProvider client={queryClient}>
      <BasFiche entityId="e1" rang={null} classable experiences={[]} typesDExperience={['READ']} variants={[]} tagIds={tagIds} tags={[SEINEN]} />
    </QueryClientProvider>,
  )
}

it('shows the tags of the work to an ordinary account, without a way to add one', () => {
  show(['t1'])
  expect(screen.getByText('seinen')).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Ajouter un tag' })).not.toBeInTheDocument()
})

it('shows no empty Tags part to an ordinary account', () => {
  show()
  expect(screen.queryByText('Tags')).not.toBeInTheDocument()
})

it('lets an administrator add a tag', () => {
  auth.useAuth.mockReturnValue({ compte: { admin: true } })
  show()
  expect(screen.getByRole('button', { name: 'Ajouter un tag' })).toBeInTheDocument()
})

it('refreshes the board of the category after a rank', async () => {
  tierLists.setGeneralRank.mockResolvedValue({})
  const queryClient = new QueryClient()
  queryClient.setQueryData(queryKeys.tierLists.general('manga'), { ranked: [], unranked: [] })
  show([], queryClient)

  await userEvent.click(screen.getByRole('button', { name: 'S' }))

  await waitFor(() => expect(queryClient.getQueryState(queryKeys.tierLists.general('manga'))?.isInvalidated).toBe(true))
})
