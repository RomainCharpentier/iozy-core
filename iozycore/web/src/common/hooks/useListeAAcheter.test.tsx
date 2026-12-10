/**
 * <b>How many things are on sale</b>, the line under the "Mes manques" title.
 *
 * <p>What breaks silently: a count of what is not out yet (it is in the
 * release calendar, not on sale), a request for a visit without an account.
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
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

function Nombre() {
  return <p>{useNombreEnVente()} en vente</p>
}

function rendre() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={queryClient}>
      <Nombre />
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  auth.estInvite = false
})

describe('how many things are on sale', () => {
  it('counts what is on sale, not what comes later', async () => {
    purchases.listToBuy.mockResolvedValue([
      ligne('dandadan', 'COMPLETE', dans(-8)),
      ligne('frieren', 'UPCOMING', dans(-2)),
      ligne('berserk', 'UPCOMING', dans(30)),
      ligne('naruto', 'WISH', null),
    ])
    rendre()
    expect(await screen.findByText('3 en vente')).toBeInTheDocument()
  })

  it('counts zero when only later releases wait', async () => {
    purchases.listToBuy.mockResolvedValue([ligne('berserk', 'UPCOMING', dans(30))])
    rendre()
    await vi.waitFor(() => expect(purchases.listToBuy).toHaveBeenCalled())
    expect(screen.getByText('0 en vente')).toBeInTheDocument()
  })

  it('asks nothing during a visit without an account', () => {
    auth.estInvite = true
    rendre()
    expect(purchases.listToBuy).not.toHaveBeenCalled()
    expect(screen.getByText('0 en vente')).toBeInTheDocument()
  })
})
