import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { listToBuy } from '@/common/api/purchases'
import { useAuth } from '@/common/hooks/useAuth'
import { grouperLignes } from '@/common/lib/groupesAAcheter'
import { queryKeys } from '@/common/lib/queryKeys'
import { isoLocal } from '@/common/lib/releaseDate'
import type { ToBuyLineDto } from '@/common/types/api'

/**
 * What is out and not here yet (A-21): the first group of "À acheter", read
 * by the count of the "Sorties" tab and by the Sorties page. It reads the same
 * list, so "Je l'ai" lowers both at once. A visit without an account, or a list
 * not loaded yet, gives an empty list.
 */
export function useSortisPasChezToi(): ToBuyLineDto[] {
  const { estInvite } = useAuth()
  const [aujourdHui] = useState(() => isoLocal(new Date()))
  const liste = useQuery({ queryKey: queryKeys.purchases.toBuy, queryFn: listToBuy, enabled: !estInvite, staleTime: 60_000 })
  if (estInvite || !liste.data) return []
  return grouperLignes(liste.data, aujourdHui).sortis
}
