import { useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { acquireElement } from '@/common/api/purchases'
import { deleteOwnership } from '@/common/api/ownerships'
import { addToWishlist } from '@/common/api/wishlist'
import { queryKeys } from '@/common/lib/queryKeys'
import { invaliderApresEnvie, invaliderApresPossession } from '@/common/lib/invalidations'
import { titreLigne } from '@/common/lib/libellesAchat'
import { useToast } from '@/common/lib/toast'
import type { AcquiredDto, ToBuyLineDto } from '@/common/types/api'

/**
 * The key of a line: a work brings one grouped line, and one per release
 * ahead. The grouped line keeps its key when its next volume is taken, so its
 * card and its panel stay in place.
 */
export function cleLigne(ligne: ToBuyLineDto): string {
  return `${ligne.entityId}:${ligne.kind}${ligne.kind === 'UPCOMING' ? `:${ligne.elements[0]?.key ?? ''}` : ''}`
}

/** The list once "Je l'ai" took the first element of one line: the rest of the line stays. */
export function sansPremierElement(lignes: ToBuyLineDto[], cible: ToBuyLineDto): ToBuyLineDto[] {
  const cle = cleLigne(cible)
  return lignes.flatMap((ligne) => {
    if (cleLigne(ligne) !== cle) return [ligne]
    const reste = ligne.elements.slice(1)
    return reste.length === 0 ? [] : [{ ...ligne, elements: reste }]
  })
}

/** Every copy just acquired is deleted, and every wish it closed comes back. */
export async function undoAcquired(acquis: AcquiredDto[]): Promise<void> {
  for (const a of acquis) {
    await deleteOwnership(a.ownershipId)
    if (a.wishRemoved) await addToWishlist(a.variantId ? { entityId: a.entityId, variantId: a.variantId } : { entityId: a.entityId })
  }
}

/** The "Annuler" of copies just acquired. Shared by all the "je l'ai" of the app. */
export function annulationAcquisition(
  acquis: AcquiredDto[],
  queryClient: QueryClient,
  toast: ReturnType<typeof useToast>,
  onUndone?: () => void,
) {
  return {
    label: 'Annuler',
    onAction: () => {
      void (async () => {
        try {
          await undoAcquired(acquis)
          onUndone?.()
        } catch (error) {
          toast(`Impossible d'annuler : ${(error as Error).message}`)
        } finally {
          invaliderApresPossession(queryClient)
          invaliderApresEnvie(queryClient)
          queryClient.invalidateQueries({ queryKey: queryKeys.works.pocket })
        }
      })()
    },
  }
}

/**
 * "Je l'ai" on the first element of a line to buy (lot 216), wherever the
 * line is shown: the "À acheter" page and the wall of the home page.
 *
 * <h2>It answers at once</h2>
 * The line loses its first element before the server answers (an optimistic
 * update): a purchase noted from the shop should not wait for the network.
 * A refusal puts the list back as it was and says why. The message that
 * follows offers "Annuler" for a few seconds (the toast), and undoing is
 * real: the copy is deleted, and the wish it closed comes back. No price is
 * asked: the server notes the new price it knows (owner, 2026-12-10).
 */
export function useJeLAi() {
  const queryClient = useQueryClient()
  const toast = useToast()

  return useMutation({
    mutationFn: (ligne: ToBuyLineDto) => acquireElement(ligne.entityId, ligne.elements[0].key),
    onMutate: async (ligne) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.purchases.toBuy })
      const avant = queryClient.getQueryData<ToBuyLineDto[]>(queryKeys.purchases.toBuy)
      if (avant) queryClient.setQueryData(queryKeys.purchases.toBuy, sansPremierElement(avant, ligne))
      return { avant }
    },
    onError: (error, _ligne, contexte) => {
      if (contexte?.avant) queryClient.setQueryData(queryKeys.purchases.toBuy, contexte.avant)
      toast(`Impossible de l'ajouter : ${error.message}`)
    },
    onSuccess: (acquis, ligne) => {
      const element = ligne.elements[0]
      const nom = element.key === 'work' ? ligne.title : titreLigne({ ...ligne, elements: [element] })
      toast(`${nom} : dans ta collection`, annulationAcquisition([acquis], queryClient, toast))
    },
    onSettled: () => invaliderApresPossession(queryClient),
  })
}
