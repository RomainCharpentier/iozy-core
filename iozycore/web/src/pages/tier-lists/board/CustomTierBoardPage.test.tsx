/**
 * <b>A custom Tier List says when a gesture fails.</b> Ranking, removing a
 * work and deleting the list used to fail without a word, while the general
 * board already showed its error.
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { queryKeys } from '@/common/lib/queryKeys'
import { ToastContext, type ToastAction } from '@/common/lib/toast'
import type { TierListDetailDto } from '@/common/types/tierList'
import { CustomTierBoardPage } from './CustomTierBoardPage'

const tierLists = vi.hoisted(() => ({
  addTierListItems: vi.fn(),
  deleteTierList: vi.fn(),
  getTierListDetail: vi.fn(),
  removeTierListItem: vi.fn(),
  setTierListItemRank: vi.fn(),
  updateTierList: vi.fn(),
}))
vi.mock('@/common/api/tierLists', () => tierLists)

const DETAIL: TierListDetailDto = {
  list: {
    id: 't1',
    name: 'Mes seinen',
    entityTypeId: 'manga',
    activeRanks: ['S', 'A', 'B', 'C'],
    description: null,
    createdAt: '2026-01-01T00:00:00Z',
    itemCount: 1,
    rankedCount: 0,
  },
  ranked: [],
  unranked: [{ entityId: 'e1', title: 'Berserk', coverImageUrl: null, rank: null }],
}

function renderPage(queryClient = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } }), undo: ToastAction[] = []) {
  function wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>
        <ToastContext.Provider value={(_message, action) => void undo.push(...(action ? [action].flat() : []))}>
          <MemoryRouter initialEntries={['/tier-lists/t1']}>{children}</MemoryRouter>
        </ToastContext.Provider>
      </QueryClientProvider>
    )
  }
  render(
    <Routes>
      <Route path="/tier-lists/:id" element={<CustomTierBoardPage />} />
    </Routes>,
    { wrapper },
  )
}

async function openBar() {
  await userEvent.click(await screen.findByRole('button', { name: 'Berserk, non classée' }))
  return screen.getByRole('region', { name: 'Rang de Berserk' })
}

describe('the custom Tier List board', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    tierLists.getTierListDetail.mockResolvedValue(DETAIL)
  })

  it('keeps its menu at the right edge when the actions wrap, or it opens off the screen', async () => {
    renderPage()

    const menu = await screen.findByRole('button', { name: 'Menu du classement' })
    expect(menu.parentElement).toHaveClass('ml-auto')
  })

  it('shows a failed rank inside the rank bar', async () => {
    tierLists.setTierListItemRank.mockRejectedValue(new Error('Classement refusé'))
    renderPage()

    const barre = await openBar()
    await userEvent.click(within(barre).getByRole('button', { name: 'S' }))

    expect(await within(barre).findByText('Classement refusé')).toBeInTheDocument()
  })

  it('refreshes the count of the list in the Classement view', async () => {
    tierLists.setTierListItemRank.mockResolvedValue({})
    const queryClient = new QueryClient()
    queryClient.setQueryData(queryKeys.tierLists.custom('manga'), [DETAIL.list])
    renderPage(queryClient)

    const barre = await openBar()
    await userEvent.click(within(barre).getByRole('button', { name: 'S' }))

    await waitFor(() => expect(queryClient.getQueryState(queryKeys.tierLists.custom('manga'))?.isInvalidated).toBe(true))
  })

  it('shows a failed removal inside the rank bar', async () => {
    tierLists.removeTierListItem.mockRejectedValue(new Error('Retrait refusé'))
    renderPage()

    const barre = await openBar()
    await userEvent.click(within(barre).getByRole('button', { name: 'Retirer de ce classement' }))

    expect(await within(barre).findByText('Retrait refusé')).toBeInTheDocument()
  })

  it('shows the work put back even when its rank could not follow', async () => {
    tierLists.getTierListDetail.mockResolvedValue({ ...DETAIL, ranked: [{ ...DETAIL.unranked[0], rank: 'S' }], unranked: [] })
    tierLists.removeTierListItem.mockResolvedValue(undefined)
    tierLists.addTierListItems.mockResolvedValue(undefined)
    tierLists.setTierListItemRank.mockRejectedValue(new Error('Serveur injoignable'))
    const undo: ToastAction[] = []
    renderPage(undefined, undo)

    await userEvent.click(await screen.findByRole('button', { name: /^Berserk/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Retirer de ce classement' }))
    await waitFor(() => expect(undo).toHaveLength(1))
    const reads = tierLists.getTierListDetail.mock.calls.length
    await expect(undo[0].onAction()).rejects.toThrow('Serveur injoignable')

    await waitFor(() => expect(tierLists.getTierListDetail.mock.calls.length).toBeGreaterThan(reads))
  })

  it('forgets the error of a closed rank bar', async () => {
    tierLists.setTierListItemRank.mockRejectedValue(new Error('Classement refusé'))
    renderPage()

    const barre = await openBar()
    await userEvent.click(within(barre).getByRole('button', { name: 'S' }))
    await within(barre).findByText('Classement refusé')
    await userEvent.click(within(barre).getByRole('button', { name: 'Fermer' }))

    expect(screen.queryByText('Classement refusé')).not.toBeInTheDocument()
    await openBar()
    expect(screen.queryByText('Classement refusé')).not.toBeInTheDocument()
  })

  it('forgets the error of a skipped work in quick ranking', async () => {
    tierLists.getTierListDetail.mockResolvedValue({
      ...DETAIL,
      unranked: [...DETAIL.unranked, { entityId: 'e2', title: 'Vagabond', coverImageUrl: null, rank: null }],
    })
    tierLists.setTierListItemRank.mockRejectedValue(new Error('Classement refusé'))
    renderPage()

    await userEvent.click(await screen.findByRole('button', { name: /Classer rapidement/ }))
    const barre = screen.getByRole('region', { name: 'Rang de Berserk' })
    await userEvent.click(within(barre).getByRole('button', { name: 'S' }))
    await within(barre).findByText('Classement refusé')
    await userEvent.click(within(barre).getByRole('button', { name: /Passer cette œuvre/ }))

    const suivante = screen.getByRole('region', { name: 'Rang de Vagabond' })
    expect(screen.queryByText('Classement refusé')).not.toBeInTheDocument()
    await userEvent.click(within(suivante).getByRole('button', { name: /Passer cette œuvre/ }))
    expect(screen.queryByText('Classement refusé')).not.toBeInTheDocument()
  })

  it('shows a failed delete inside the confirmation', async () => {
    tierLists.deleteTierList.mockRejectedValue(new Error('Suppression refusée'))
    renderPage()

    await userEvent.click(await screen.findByRole('button', { name: 'Menu du classement' }))
    await userEvent.click(screen.getByRole('button', { name: /Supprimer ce classement/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Confirmer' }))

    const menu = screen.getByRole('dialog', { name: 'Menu du classement' })
    expect(await within(menu).findByText('Suppression refusée')).toBeInTheDocument()
  })
})
