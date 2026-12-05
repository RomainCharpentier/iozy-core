/**
 * <b>The count of the "Sorties" tab (A-21.3).</b>
 *
 * <p>What breaks silently: a badge that counts the whole list to buy instead of
 * what is out, a "0" badge, a badge for a visit without an account.
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { LienNav } from '@/common/components/layout/LienNav'
import { NAV_ITEMS } from '@/common/components/layout/navItems'
import { isoLocal } from '@/common/lib/releaseDate'
import type { ToBuyLineDto } from '@/common/types/api'
import { useSortisPasChezToi } from './useSortisPasChezToi'

const purchases = vi.hoisted(() => ({ listToBuy: vi.fn() }))
vi.mock('@/common/api/purchases', () => purchases)
const auth = vi.hoisted(() => ({ estInvite: false }))
vi.mock('@/common/hooks/useAuth', () => ({ useAuth: () => auth }))

function dans(jours: number): string {
  const d = new Date()
  return isoLocal(new Date(d.getFullYear(), d.getMonth(), d.getDate() + jours))
}

function ligne(entityId: string, kind: ToBuyLineDto['kind'], releaseDate: string | null): ToBuyLineDto {
  return {
    entityId,
    entityTypeId: 'manga',
    title: entityId,
    coverImageUrl: null,
    kind,
    collectorStatus: 'ONGOING',
    releaseDate: kind === 'UPCOMING' ? releaseDate : null,
    releasePrecision: kind === 'UPCOMING' ? 'DAY' : null,
    elements: [{ key: 'volume-2', label: 'Tome 2', number: 2, coverImageUrl: null, state: 'MISSING', releaseDate }],
  }
}

const SORTIES = NAV_ITEMS.find((item) => item.cle === 'sorties')!

function Onglet() {
  const sortis = useSortisPasChezToi()
  return (
    <LienNav item={SORTIES} active={false} className="" compte={sortis.length}>
      Sorties
    </LienNav>
  )
}

function rendre() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <Onglet />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  auth.estInvite = false
})

describe('the count of the Sorties tab', () => {
  it('counts what is out and not here yet, not the rest of the list to buy', async () => {
    purchases.listToBuy.mockResolvedValue([
      ligne('dandadan', 'COMPLETE', dans(-8)),
      ligne('frieren', 'UPCOMING', dans(-2)),
      ligne('berserk', 'UPCOMING', dans(30)),
      ligne('naruto', 'WISH', null),
    ])
    rendre()
    expect(await screen.findByRole('link', { name: 'Sorties, 2 sortis pas encore chez toi' })).toBeInTheDocument()
  })

  it('shows no badge at zero', async () => {
    purchases.listToBuy.mockResolvedValue([ligne('berserk', 'UPCOMING', dans(30))])
    rendre()
    await vi.waitFor(() => expect(purchases.listToBuy).toHaveBeenCalled())
    expect(screen.getByRole('link')).toHaveAccessibleName('Sorties')
  })

  it('asks nothing during a visit without an account', () => {
    auth.estInvite = true
    rendre()
    expect(purchases.listToBuy).not.toHaveBeenCalled()
    expect(screen.getByRole('link')).toHaveAccessibleName('Sorties')
  })
})
