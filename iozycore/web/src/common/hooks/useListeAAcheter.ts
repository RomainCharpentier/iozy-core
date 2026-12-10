import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { listToBuy } from '@/common/api/purchases'
import { useAuth } from '@/common/hooks/useAuth'
import { compterEnVente, grouperLignes } from '@/common/lib/groupesAAcheter'
import { queryKeys } from '@/common/lib/queryKeys'
import { isoLocal } from '@/common/lib/releaseDate'
import type { ToBuyLineDto } from '@/common/types/api'

/** The list to buy, for the title of "Mes manques" and its calendar. A visit without an account reads nothing. */
function useListe(): { lignes: ToBuyLineDto[] | null; aujourdHui: string } {
  const { estInvite } = useAuth()
  const [aujourdHui] = useState(() => isoLocal(new Date()))
  const liste = useQuery({ queryKey: queryKeys.purchases.toBuy, queryFn: listToBuy, enabled: !estInvite, staleTime: 60_000 })
  return { lignes: estInvite ? null : (liste.data ?? null), aujourdHui }
}

/**
 * What is out and not here yet (A-21): the left of the Frise view. It reads
 * the same list as "Mes manques", so "Je l'ai" lowers both at once. A visit
 * without an account, or a list not loaded yet, gives an empty list.
 */
export function useSortisPasChezToi(): ToBuyLineDto[] {
  const { lignes, aujourdHui } = useListe()
  return lignes ? grouperLignes(lignes, aujourdHui).sortis : []
}

/** How many things are on sale and not here yet: the line under the "Mes manques" title. */
export function useNombreEnVente(): number {
  const { lignes, aujourdHui } = useListe()
  return lignes ? compterEnVente(lignes, aujourdHui) : 0
}
