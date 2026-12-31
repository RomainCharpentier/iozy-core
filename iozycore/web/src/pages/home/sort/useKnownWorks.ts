import { useQuery } from '@tanstack/react-query'
import type { KnownWork } from './deck'

/** Famous works of the built-in categories: a new installation has an empty catalogue, and maybe no source to ask. */
export function useKnownWorks() {
  return useQuery({
    queryKey: ['known-works'],
    queryFn: async () => (await import('./knownWorks.json')).default as unknown as Record<string, KnownWork[]>,
    staleTime: Infinity,
  })
}
