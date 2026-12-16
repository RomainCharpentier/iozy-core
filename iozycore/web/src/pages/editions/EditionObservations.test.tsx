/**
 * The recorded prices of an edition. Nobody types one here, not even an
 * administrator (owner, 2026-12-10): they come from the listings analysed.
 * A wrong one can still be removed.
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { ReactNode } from 'react'
import { EditionObservations } from './EditionObservations'

const api = vi.hoisted(() => ({
  listMarketObservations: vi.fn(),
  deleteMarketObservation: vi.fn(),
}))
vi.mock('@/common/api/purchaseAnalysis', () => api)

const toast = vi.hoisted(() => ({ useToast: () => vi.fn() }))
vi.mock('@/common/lib/toast', () => toast)

function enrobage({ children }: { children: ReactNode }) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
}

async function ecran() {
  render(<EditionObservations editionId="ed-1" editionName="Standard" />, { wrapper: enrobage })
  await waitFor(() => expect(api.listMarketObservations).toHaveBeenCalled())
}

const releve = {
  id: 'obs-1',
  mangaEditionId: 'ed-1',
  scope: null,
  observedPrice: 45,
  platform: 'VINTED',
  observedCondition: null,
  observedAt: '2026-12-01',
  note: null,
  origin: 'ANALYZED_LISTING',
  listingIdentity: null,
}

beforeEach(() => {
  vi.clearAllMocks()
  api.listMarketObservations.mockResolvedValue([])
  api.deleteMarketObservation.mockResolvedValue(undefined)
})

describe('the recorded prices of an edition', () => {
  it('says when there is none, and offers no field to type one', async () => {
    await ecran()

    expect(await screen.findByText(/Aucun prix relevé pour cette édition/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Relever un prix/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('spinbutton')).not.toBeInTheDocument()
  })

  it('says it could not read them, never that there is none', async () => {
    api.listMarketObservations.mockRejectedValue(new Error('Le serveur ne répond pas.'))
    await ecran()

    expect(await screen.findByText('Le serveur ne répond pas.')).toBeInTheDocument()
    expect(screen.queryByText(/Aucun prix relevé/)).not.toBeInTheDocument()
    expect(screen.queryByText(/\(0\)/)).not.toBeInTheDocument()
  })

  it('removes a wrong one', async () => {
    api.listMarketObservations.mockResolvedValue([releve])
    await ecran()

    await userEvent.click(await screen.findByRole('button', { name: /Supprimer le prix relevé de 45.*pour Standard/ }))

    await waitFor(() => expect(api.deleteMarketObservation).toHaveBeenCalledWith('obs-1'))
  })
})
