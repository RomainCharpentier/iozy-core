import { useMutation, useQueryClient } from '@tanstack/react-query'
import { acquireElement } from '@/common/api/purchases'
import { deleteOwnership } from '@/common/api/ownerships'
import { addToWishlist } from '@/common/api/wishlist'
import { queryKeys } from '@/common/lib/queryKeys'
import { invaliderApresEnvie, invaliderApresPossession } from '@/common/lib/invalidations'
import { titreLigne } from '@/common/lib/libellesAchat'
import { useToast } from '@/common/lib/toast'
import type { AcquiredDto, ToBuyLineDto } from '@/common/types/api'

/**
 * "Je les ai" from the bar of "Mes manques" (A-22, choose then act): each
 * line passed carries only its chosen elements, and each one goes into the
 * collection.
 *
 * <p>Like the single gesture (useJeLAi), the lines leave the list at once and
 * one "Annuler" puts back the exact state: every copy created is deleted, and
 * every wish it closed comes back. When the server refuses one line, what was
 * already added stays added, the list is read again, and the message says
 * which one failed.
 */
export function useJeLesAi(demanderPrix?: (achats: { ownershipId: string; ligne: ToBuyLineDto }[]) => void) {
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
      // What each copy is, in the order of `acquis`: "Ajouter le prix" names them.
      const achetes: ToBuyLineDto[] = []
      for (const ligne of lignes) {
        for (const element of ligne.elements) {
          try {
            acquis.push(await acquireElement(ligne.entityId, element.key))
            achetes.push({ ...ligne, elements: [element] })
          } catch (error) {
            return { acquis, achetes, echec: { ligne: { ...ligne, elements: [element] }, message: (error as Error).message } }
          }
        }
      }
      return { acquis, achetes, echec: null }
    },
    onMutate: async (lignes) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.purchases.toBuy })
      const avant = queryClient.getQueryData<ToBuyLineDto[]>(queryKeys.purchases.toBuy)
      if (avant) queryClient.setQueryData(queryKeys.purchases.toBuy, sansLesElements(avant, lignes))
    },
    onSuccess: ({ acquis, achetes, echec }, lignes) => {
      const nom = (ligne: ToBuyLineDto) => titreLigne({ ...ligne, elements: [ligne.elements[0]] })
      const message =
        acquis.length === 1 ? `${nom(lignes[0])} : dans ta collection` : `${acquis.length} ajouts dans ta collection`
      // One message: a second one would hide the first.
      const refus = echec ? `Impossible d'ajouter ${nom(echec.ligne)} : ${echec.message}` : null
      if (acquis.length === 0) toast(refus ?? 'Rien n’a été ajouté')
      else {
        const prix = demanderPrix && {
          label: 'Ajouter le prix',
          onAction: () => demanderPrix(acquis.map((a, i) => ({ ownershipId: a.ownershipId, ligne: achetes[i] }))),
        }
        const annulation = { label: 'Annuler', onAction: () => void annuler(acquis) }
        toast(refus ? `${message}. ${refus}` : message, prix ? [annulation, prix] : annulation)
      }
    },
    onError: (error) => toast(`Impossible de les ajouter : ${error.message}`),
    onSettled: () => invaliderApresPossession(queryClient),
  })
}

/** The list once the chosen elements are taken: a line keeps what was not chosen. */
function sansLesElements(avant: ToBuyLineDto[], pris: ToBuyLineDto[]): ToBuyLineDto[] {
  return avant.flatMap((ligne) => {
    const choisie = pris.find((p) => p.entityId === ligne.entityId && p.kind === ligne.kind)
    if (!choisie) return [ligne]
    const cles = new Set(choisie.elements.map((e) => e.key))
    const reste = ligne.elements.filter((e) => !cles.has(e.key))
    return reste.length === 0 ? [] : [{ ...ligne, elements: reste }]
  })
}
