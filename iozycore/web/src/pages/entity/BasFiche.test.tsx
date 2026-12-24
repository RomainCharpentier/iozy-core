/**
 * <b>A rank given on the work page reaches the Classement view.</b> The page
 * only refreshed its own summary: the board, still fresh in the cache, kept
 * the work under "à classer".
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { queryKeys } from '@/common/lib/queryKeys'
import { BasFiche } from './BasFiche'

const tierLists = vi.hoisted(() => ({ setGeneralRank: vi.fn() }))
vi.mock('@/common/api/tierLists', () => tierLists)

it('refreshes the board of the category after a rank', async () => {
  tierLists.setGeneralRank.mockResolvedValue({})
  const queryClient = new QueryClient()
  queryClient.setQueryData(queryKeys.tierLists.general('manga'), { ranked: [], unranked: [] })
  render(
    <QueryClientProvider client={queryClient}>
      <BasFiche entityId="e1" rang={null} classable experiences={[]} typesDExperience={['READ']} variants={[]} tagIds={[]} tags={[]} />
    </QueryClientProvider>,
  )

  await userEvent.click(screen.getByRole('button', { name: 'S' }))

  await waitFor(() => expect(queryClient.getQueryState(queryKeys.tierLists.general('manga'))?.isInvalidated).toBe(true))
})
