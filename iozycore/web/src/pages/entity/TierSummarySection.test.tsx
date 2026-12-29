/** "Mes classements" never hides a failure: a failed load is not "ranked nowhere". */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { expect, it, vi } from 'vitest'
import { TierSummarySection } from './TierSummarySection'

const tierLists = vi.hoisted(() => ({ getEntityTierSummary: vi.fn() }))
vi.mock('@/common/api/tierLists', () => tierLists)

function show() {
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter>
        <TierSummarySection entityId="e1" />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

it('shows the load error', async () => {
  tierLists.getEntityTierSummary.mockRejectedValue(new Error('Serveur injoignable'))
  show()
  expect(await screen.findByText('Classements indisponibles : Serveur injoignable')).toBeInTheDocument()
})

it('names the lists that rank the work, and shows nothing when there is none', async () => {
  tierLists.getEntityTierSummary.mockResolvedValue({ generalRank: 'S', customRanks: [{ tierListId: 'l1', tierListName: 'Coups de cœur', rank: 'A' }] })
  show()
  expect(await screen.findByRole('link', { name: /Coups de cœur/ })).toHaveAttribute('href', '/tier-lists/l1')

  tierLists.getEntityTierSummary.mockClear().mockResolvedValue({ generalRank: 'S', customRanks: [] })
  const { container } = show()
  await waitFor(() => expect(tierLists.getEntityTierSummary).toHaveBeenCalled())
  expect(container).toBeEmptyDOMElement()
})
