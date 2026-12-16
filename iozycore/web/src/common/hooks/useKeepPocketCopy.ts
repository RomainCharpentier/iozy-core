import { useEffect } from 'react'
import { useQuery, useQueryClient, type QueryKey } from '@tanstack/react-query'
import { listEntityTypes } from '@/common/api/entityTypes'
import { listToBuy } from '@/common/api/purchases'
import { fetchPocket } from '@/common/api/works'
import { useAuth } from '@/common/hooks/useAuth'
import { coverOfLine } from '@/common/lib/groupesAAcheter'
import { keepCovers } from '@/common/lib/keptCovers'
import { writePocketCopy } from '@/common/lib/pocketCopy'
import { queryKeys } from '@/common/lib/queryKeys'

/**
 * Keeps the pocket copy fresh while the app is online: read at each opening and
 * when the app comes back to the front after five minutes, written on the device.
 * A visitor has no collection, so no copy.
 *
 * Its parts are read together, all or none: one date stands for the whole copy,
 * and a part that does not arrive must not erase the one already kept.
 */
export function useKeepPocketCopy() {
  const { compte, estInvite } = useAuth()
  const queryClient = useQueryClient()
  // Through the cache: a page asking for the same thing now shares the request.
  const read = <T,>(queryKey: QueryKey, queryFn: () => Promise<T>) => queryClient.fetchQuery({ queryKey, queryFn, staleTime: 0 })
  const { data, dataUpdatedAt } = useQuery({
    queryKey: queryKeys.works.pocketCopy,
    queryFn: async () => {
      const [works, toBuy, types] = await Promise.all([
        read(queryKeys.works.pocket, fetchPocket),
        read(queryKeys.purchases.toBuy, listToBuy),
        read(queryKeys.entityTypes.all, listEntityTypes),
      ])
      return { works, toBuy, types }
    },
    enabled: !!compte && !estInvite,
    staleTime: 5 * 60_000,
  })
  useEffect(() => {
    if (!data) return
    writePocketCopy(data, new Date(dataUpdatedAt))
    void keepCovers(data.toBuy.map(coverOfLine).filter((url) => url !== null))
  }, [data, dataUpdatedAt])
}
