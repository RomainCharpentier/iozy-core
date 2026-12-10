/**
 * <b>The count of the "Mes manques" tab.</b>
 *
 * <p>What breaks silently: a badge that counts what is not out yet (it is in
 * the Frise view, not on sale), a "0" badge, a badge for a visit without an account.
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { LienNav } from '@/common/components/layout/LienNav'
import { NAV_ITEMS } from '@/common/components/layout/navItems'
import { isoLocal } from '@/common/lib/releaseDate'
import type { ToBuyLineDto } from '@/common/types/api'
import { useNombreEnVente } from './useListeAAcheter'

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

const MANQUES = NAV_ITEMS.find((item) => item.cle === 'acheter')!

function Onglet() {
  const nombre = useNombreEnVente()
  return (
    <LienNav item={MANQUES} active={false} className="" compte={nombre}>
      Mes manques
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

describe('the count of the Mes manques tab', () => {
  it('counts what is on sale, not what comes later', async () => {
    purchases.listToBuy.mockResolvedValue([
      ligne('dandadan', 'COMPLETE', dans(-8)),
      ligne('frieren', 'UPCOMING', dans(-2)),
      ligne('berserk', 'UPCOMING', dans(30)),
      ligne('naruto', 'WISH', null),
    ])
    rendre()
    expect(await screen.findByRole('link', { name: 'Mes manques, 3 en vente' })).toBeInTheDocument()
  })

  it('shows no badge at zero', async () => {
    purchases.listToBuy.mockResolvedValue([ligne('berserk', 'UPCOMING', dans(30))])
    rendre()
    await vi.waitFor(() => expect(purchases.listToBuy).toHaveBeenCalled())
    expect(screen.getByRole('link')).toHaveAccessibleName('Mes manques')
  })

  it('asks nothing during a visit without an account', () => {
    auth.estInvite = true
    rendre()
    expect(purchases.listToBuy).not.toHaveBeenCalled()
    expect(screen.getByRole('link')).toHaveAccessibleName('Mes manques')
  })
})
