import { useQuery } from '@tanstack/react-query'
import { fetchCollectionSpending, listToBuy } from '@/common/api/purchases'
import { getNearCompleteSuggestions } from '@/common/api/purchaseAnalysis'
import { getCollectionValue } from '@/common/api/insights'
import { queryKeys } from '@/common/lib/queryKeys'

/**
 * The data of the Liste view of "Mes manques": what is on sale, what the
 * collection already cost and is worth (new and second-hand), and what
 * finishing a series costs. "Je les ai"
 * lives in useJeLesAi (lot 254).
 */
export function useAcheter() {
  // Read again on arrival, even when the home page has it: this is where one buys, and a
  // change made elsewhere (another device) must not wait for the cache to age.
  const liste = useQuery({ queryKey: queryKeys.purchases.toBuy, queryFn: listToBuy, refetchOnMount: 'always' })
  const paye = useQuery({ queryKey: queryKeys.purchases.collection, queryFn: fetchCollectionSpending })
  const vaut = useQuery({ queryKey: queryKeys.insights.value, queryFn: getCollectionValue })
  // What finishing a series costs (lot 223): optional, a line without it says "prix ?".
  const couts = useQuery({ queryKey: queryKeys.purchaseAnalysis.nearCompleteSuggestions, queryFn: getNearCompleteSuggestions, retry: false })

  return { liste, paye, vaut, couts: couts.data ?? [] }
}
