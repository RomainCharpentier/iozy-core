/** "Annuler" puts every screen back, the volumes of the home page included. */
import { QueryClient } from '@tanstack/react-query'
import { expect, it, vi } from 'vitest'
import { annulationAcquisition } from './useJeLAi'
import { queryKeys } from '@/common/lib/queryKeys'

const deleteOwnership = vi.hoisted(() => vi.fn().mockResolvedValue(undefined))
vi.mock('@/common/api/ownerships', () => ({ deleteOwnership }))
const addToWishlist = vi.hoisted(() => vi.fn().mockResolvedValue({}))
vi.mock('@/common/api/wishlist', () => ({ addToWishlist }))

it('reads the owned numbers again once the copy is gone', async () => {
  const queryClient = new QueryClient()
  const invalidate = vi.spyOn(queryClient, 'invalidateQueries')

  annulationAcquisition([{ ownershipId: 'o6', entityId: 'berserk', variantId: 'v6', wishRemoved: false }], queryClient, vi.fn()).onAction()

  await vi.waitFor(() => expect(invalidate).toHaveBeenCalledWith({ queryKey: queryKeys.works.pocket }))
  expect(deleteOwnership).toHaveBeenCalledWith('o6')
  expect(addToWishlist).not.toHaveBeenCalled()
})

it('gives back the wish that buying the volume closed', async () => {
  annulationAcquisition([{ ownershipId: 'o7', entityId: 'berserk', variantId: 'v7', wishRemoved: true }], new QueryClient(), vi.fn()).onAction()

  await vi.waitFor(() => expect(addToWishlist).toHaveBeenCalledWith({ entityId: 'berserk', variantId: 'v7' }))
})
