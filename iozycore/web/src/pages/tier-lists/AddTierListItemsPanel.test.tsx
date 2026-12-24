/** The candidates need two lists: when either fails, the panel says so instead of staying empty. */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { AddTierListItemsPanel } from './AddTierListItemsPanel'

vi.mock('@/common/api/entities', () => ({ searchEntities: vi.fn().mockResolvedValue([]) }))
vi.mock('@/common/api/ownerships', () => ({ listAllOwnerships: vi.fn().mockRejectedValue(new Error('Serveur injoignable')) }))
vi.mock('@/common/api/tierLists', () => ({ addTierListItems: vi.fn() }))

it('says when the owned works could not be read', async () => {
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <AddTierListItemsPanel tierListId="t1" entityTypeId={null} alreadyAddedIds={new Set()} onClose={vi.fn()} />
    </QueryClientProvider>,
  )
  expect(await screen.findByText('Serveur injoignable')).toBeInTheDocument()
})
