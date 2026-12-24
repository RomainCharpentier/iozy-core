/** <b>A deleted work leaves every list</b>, not only the search: the home page and the collection read others. */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { expect, it, vi } from 'vitest'
import { queryKeys } from '@/common/lib/queryKeys'
import { DeleteEntitySection } from './DeleteEntitySection'

const entities = vi.hoisted(() => ({ deleteEntity: vi.fn() }))
vi.mock('@/common/api/entities', () => entities)

it('refreshes the works, the wishes and what is to buy', async () => {
  entities.deleteEntity.mockResolvedValue(undefined)
  const queryClient = new QueryClient()
  const lists = [queryKeys.works.list, queryKeys.wishlist.all, queryKeys.purchases.toBuy]
  for (const key of lists) queryClient.setQueryData(key, [])
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <DeleteEntitySection entityId="e1" entityTitle="Berserk" />
      </MemoryRouter>
    </QueryClientProvider>,
  )

  await userEvent.click(screen.getByRole('button', { name: 'Supprimer' }))
  await userEvent.click(screen.getByRole('button', { name: 'Confirmer la suppression' }))

  await waitFor(() => expect(lists.map((key) => queryClient.getQueryState(key)?.isInvalidated)).toEqual([true, true, true]))
})
