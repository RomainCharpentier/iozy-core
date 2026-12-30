import { useRef } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { writePitches, type PitchDto } from '@/common/api/home'
import { queryKeys } from '@/common/lib/queryKeys'
import { workKey } from '@/common/lib/workKey'
import type { Reco } from './composeHome'

/** The texts asked at once: the next ideas are ready when one gets to them. */
const TOGETHER = 12

/**
 * What the featured idea is about. The server writes most of them ahead; an idea found
 * since then is asked together with the next ones, because the model counts its questions.
 * Without an answer the idea stands without its text.
 */
export function usePitch(featured: Reco | undefined, shown: Reco[]): { pitch: PitchDto | null; writing: boolean } {
  const queryClient = useQueryClient()
  const asked = useRef(new Map<string, Promise<Map<string, PitchDto | null>>>())
  const id = featured ? workKey(featured) : ''

  const query = useQuery({
    queryKey: queryKeys.home.pitch(id),
    queryFn: async () => {
      let answer = asked.current.get(id)
      if (!answer) {
        const batch = [featured!, ...shown.filter((r) => r !== featured && !r.pitch && !asked.current.has(workKey(r)))].slice(0, TOGETHER)
        answer = writePitches(batch.map((r) => ({ title: r.title, entityTypeId: r.entityTypeId })))
          .catch(() => [])
          .then((pitches) => new Map(batch.map((r, i) => [workKey(r), pitches[i] ?? null])))
        for (const r of batch) asked.current.set(workKey(r), answer)
        void answer.then((all) => all.forEach((pitch, key) => key !== id && queryClient.setQueryData(queryKeys.home.pitch(key), pitch)))
      }
      return (await answer).get(id) ?? null
    },
    enabled: !!featured && !featured.pitch,
    staleTime: Infinity,
    retry: false,
  })
  return { pitch: featured?.pitch ?? query.data ?? null, writing: query.isLoading }
}
