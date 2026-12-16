import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { readPocketCopy, writePocketCopy } from '@/common/lib/pocketCopy'
import { useKeepPocketCopy } from './useKeepPocketCopy'

const api = vi.hoisted(() => ({ fetchPocket: vi.fn(), listToBuy: vi.fn(), listEntityTypes: vi.fn() }))
vi.mock('@/common/api/works', () => ({ fetchPocket: api.fetchPocket }))
vi.mock('@/common/api/purchases', () => ({ listToBuy: api.listToBuy }))
vi.mock('@/common/api/entityTypes', () => ({ listEntityTypes: api.listEntityTypes }))
vi.mock('@/common/hooks/useAuth', () => ({ useAuth: () => ({ compte: { id: '1' }, estInvite: false }) }))

const LINE = { entityId: 'op', title: 'One Piece', coverImageUrl: null, elements: [] }

function keep() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  renderHook(() => useKeepPocketCopy(), {
    wrapper: ({ children }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>,
  })
}

describe('the copy kept while online', () => {
  beforeEach(() => {
    localStorage.clear()
    api.fetchPocket.mockReset().mockResolvedValue([{ entityId: 'op', title: 'One Piece' }])
    api.listToBuy.mockReset().mockResolvedValue([LINE])
    api.listEntityTypes.mockReset().mockResolvedValue([])
  })

  it('keeps what is owned and what to look for, read at the same time', async () => {
    keep()
    await waitFor(() => expect(readPocketCopy()).toMatchObject({ works: [{ entityId: 'op' }], toBuy: [LINE] }))
  })

  it('leaves the kept copy and its date alone when a part of the new one does not arrive', async () => {
    writePocketCopy({ works: [], toBuy: [LINE as never], types: [] }, new Date('2026-12-01T10:00:00Z'))
    const before = readPocketCopy()
    api.listToBuy.mockRejectedValue(new Error('weak signal'))
    keep()
    await waitFor(() => expect(api.listToBuy).toHaveBeenCalled())
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(readPocketCopy()).toEqual(before)
  })
})
