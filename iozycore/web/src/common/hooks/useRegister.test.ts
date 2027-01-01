import { QueryClient } from '@tanstack/react-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { typeDeCollection } from '@/test/fixtures'
import { detailsQuery, registerWork } from './useRegister'

const api = vi.hoisted(() => ({ quickAdd: vi.fn(), listOwnerships: vi.fn(), importer: vi.fn(), details: vi.fn() }))
vi.mock('@/common/api/entities', () => ({ quickAdd: api.quickAdd }))
vi.mock('@/common/api/ownerships', () => ({ listOwnerships: api.listOwnerships }))
vi.mock('@/common/api/shelfImport', () => ({ importerDepuisLEtagere: api.importer }))
vi.mock('@/common/api/wishlist', () => ({ listWishlist: () => Promise.resolve([{ variantId: 'v2' }]) }))
vi.mock('@/common/api/metadata', () => ({ detailsOeuvre: api.details }))

const work = { title: 'Thorgal', type: { ...typeDeCollection('COMIC', 'BD'), hasMetadataProvider: true }, cover: null, attributes: { bnfId: 'cb34307115f' } }
const copy = (n: number) => ({ id: `o${n}`, variantId: `v${n}`, status: 'OWNED' })

beforeEach(() => vi.clearAllMocks())

describe('the first albums of a comic', () => {
  it('are registered in one call, with what a screen already read, and can be taken back', async () => {
    const queryClient = new QueryClient()
    queryClient.setQueryData(detailsQuery(work).queryKey, { publisher: 'Le Lombard' })
    api.quickAdd.mockResolvedValue({ entityId: 'e1', added: 2 })
    api.listOwnerships.mockResolvedValue([copy(1), copy(2)])

    const acquired = await registerWork(work, 2, queryClient)

    expect(api.quickAdd).toHaveBeenCalledTimes(1)
    expect(api.quickAdd.mock.calls[0][0]).toMatchObject({ volumesUpTo: 2, attributes: { bnfId: 'cb34307115f', publisher: 'Le Lombard' } })
    expect(api.importer).not.toHaveBeenCalled()
    expect(api.details).not.toHaveBeenCalled()
    expect(acquired.map((a) => [a.ownershipId, a.wishRemoved])).toEqual([['o1', false], ['o2', true]])
  })

  it('are not taken back with the ones already there', async () => {
    api.quickAdd.mockResolvedValue({ entityId: 'e1', added: 1 })
    api.listOwnerships.mockResolvedValue([copy(1), copy(2)])
    expect(await registerWork(work, 2, new QueryClient())).toEqual([])
  })
})
