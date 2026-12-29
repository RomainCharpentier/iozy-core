import { useRef } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { acquireElement } from '@/common/api/purchases'
import { annulationAcquisition } from '@/common/hooks/useJeLAi'
import { queryKeys } from '@/common/lib/queryKeys'
import { invaliderApresPossession } from '@/common/lib/invalidations'
import { titreLigne } from '@/common/lib/libellesAchat'
import { useToast } from '@/common/lib/toast'
import type { AcquiredDto, ToBuyLineDto } from '@/common/types/api'

const KEY = ['works', 'take']

/**
 * "J'ai le 7" and "Je les ai" of "Mes manques" (A-22): the line passed carries
 * only the elements to take, and each one goes into the collection.
 *
 * <p>They leave the list at once and one "Annuler" puts back the exact state:
 * every copy created is deleted, and every wish it closed comes back. When the
 * server refuses one, what was already added stays added, the list is read
 * again, and the message says which one failed.
 *
 * <p>Cards clicked one after the other are sent one after the other, and end
 * in one message and one reading of the list: a message hides the one before,
 * with its "Annuler", and a list read too early brings back a card on its way.
 */
export function useJeLesAi() {
  const queryClient = useQueryClient()
  const toast = useToast()
  const done = useRef<{ taken: { name: string; copy: AcquiredDto }[]; refusals: string[] }>({ taken: [], refusals: [] })

  return useMutation({
    mutationKey: KEY,
    scope: { id: KEY.join() },
    mutationFn: async (ligne: ToBuyLineDto) => {
      for (const element of ligne.elements) {
        const name = titreLigne({ ...ligne, elements: [element] })
        try {
          done.current.taken.push({ name, copy: await acquireElement(ligne.entityId, element.key) })
        } catch (error) {
          done.current.refusals.push(`Impossible d'ajouter ${name} : ${(error as Error).message}`)
          return
        }
      }
    },
    onMutate: async (ligne) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.purchases.toBuy })
      const avant = queryClient.getQueryData<ToBuyLineDto[]>(queryKeys.purchases.toBuy)
      if (avant) queryClient.setQueryData(queryKeys.purchases.toBuy, sansLesElements(avant, ligne))
    },
    onSettled: () => {
      // This one still counts: more than one means others are waiting.
      if (queryClient.isMutating({ mutationKey: KEY }) > 1) return
      const { taken, refusals } = done.current
      done.current = { taken: [], refusals: [] }
      const added = taken.length === 1 ? `${taken[0].name} : dans ta collection` : `${taken.length} ajouts dans ta collection`
      if (taken.length === 0) toast(refusals.join('. '))
      else toast([added, ...refusals].join('. '), annulationAcquisition(taken.map((t) => t.copy), queryClient, toast))
      return invaliderApresPossession(queryClient)
    },
  })
}

/** The list once the chosen elements are taken: a line keeps what was not chosen. */
function sansLesElements(avant: ToBuyLineDto[], pris: ToBuyLineDto): ToBuyLineDto[] {
  const cles = new Set(pris.elements.map((e) => e.key))
  return avant.flatMap((ligne) => {
    if (ligne.entityId !== pris.entityId || ligne.kind !== pris.kind) return [ligne]
    const reste = ligne.elements.filter((e) => !cles.has(e.key))
    return reste.length === 0 ? [] : [{ ...ligne, elements: reste }]
  })
}
