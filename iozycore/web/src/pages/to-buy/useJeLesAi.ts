import { useMutation, useQueryClient } from '@tanstack/react-query'
import { acquireElement } from '@/common/api/purchases'
import { deleteOwnership } from '@/common/api/ownerships'
import { addToWishlist } from '@/common/api/wishlist'
import { sansPremierElement } from '@/common/hooks/useJeLAi'
import { queryKeys } from '@/common/lib/queryKeys'
import { invaliderApresEnvie, invaliderApresPossession } from '@/common/lib/invalidations'
import { titreLigne } from '@/common/lib/libellesAchat'
import { useToast } from '@/common/lib/toast'
import type { AcquiredDto, ToBuyLineDto } from '@/common/types/api'

/**
 * "Je les ai" from the bar of "À acheter" (A-22, choose then act): the first
 * element of each chosen line goes into the collection.
 *
 * <p>Like the single gesture (useJeLAi), the lines leave the list at once and
 * one "Annuler" puts back the exact state: every copy created is deleted, and
 * every wish it closed comes back. When the server refuses one line, what was
 * already added stays added, the list is read again, and the message says
 * which one failed.
 */
export function useJeLesAi() {
  const queryClient = useQueryClient()
  const toast = useToast()

  const annuler = async (acquis: AcquiredDto[]) => {
    try {
      for (const a of acquis) {
        await deleteOwnership(a.ownershipId)
        if (a.wishRemoved) await addToWishlist(a.variantId ? { entityId: a.entityId, variantId: a.variantId } : { entityId: a.entityId })
      }
    } catch (error) {
      toast(`Impossible d'annuler : ${(error as Error).message}`)
    } finally {
      invaliderApresPossession(queryClient)
      invaliderApresEnvie(queryClient)
    }
  }

  return useMutation({
    mutationFn: async (lignes: ToBuyLineDto[]) => {
      const acquis: AcquiredDto[] = []
      for (const ligne of lignes) {
        try {
          acquis.push(await acquireElement(ligne.entityId, ligne.elements[0].key))
        } catch (error) {
          return { acquis, echec: { ligne, message: (error as Error).message } }
        }
      }
      return { acquis, echec: null }
    },
    onMutate: async (lignes) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.purchases.toBuy })
      const avant = queryClient.getQueryData<ToBuyLineDto[]>(queryKeys.purchases.toBuy)
      if (avant) queryClient.setQueryData(queryKeys.purchases.toBuy, lignes.reduce(sansPremierElement, avant))
    },
    onSuccess: ({ acquis, echec }, lignes) => {
      const nom = (ligne: ToBuyLineDto) => titreLigne({ ...ligne, elements: [ligne.elements[0]] })
      const message =
        acquis.length === 1 ? `${nom(lignes[0])} : dans ta collection` : `${acquis.length} ajouts dans ta collection`
      // One message: a second one would hide the first.
      const refus = echec ? `Impossible d'ajouter ${nom(echec.ligne)} : ${echec.message}` : null
      if (acquis.length === 0) toast(refus ?? 'Rien n’a été ajouté')
      else toast(refus ? `${message}. ${refus}` : message, { label: 'Annuler', onAction: () => void annuler(acquis) })
    },
    onError: (error) => toast(`Impossible de les ajouter : ${error.message}`),
    onSettled: () => invaliderApresPossession(queryClient),
  })
}
