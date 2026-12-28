import { useMutation, useQueryClient } from '@tanstack/react-query'
import { addToWishlist, listWishlist, removeFromWishlist } from '@/common/api/wishlist'
import { setCollectorStatus } from '@/common/api/works'
import { invaliderApresEnvie, invaliderApresPossession } from '@/common/lib/invalidations'
import { useToast } from '@/common/lib/toast'
import type { ToBuyLineDto, WishlistEntryResponse } from '@/common/types/api'

export type Arret = 'PAUSED' | 'DROPPED' | 'WISH'

/**
 * The "…" menu of a line (maquette `mes-manques-v5.html`): stop wanting it,
 * without a trip to the detail page. Each choice says what it did and offers
 * a real "Annuler":
 * <ul>
 *   <li>PAUSED, "Mettre en pause": the series folds at the bottom of its type;</li>
 *   <li>DROPPED, "Ne plus suivre": kept as it is, what is owned stays owned;</li>
 *   <li>WISH, "Retirer de mes envies": every wish on the work goes, and comes
 *       back exactly (the same volumes) on "Annuler".</li>
 * </ul>
 */
export function useArreterDeVouloir() {
  const queryClient = useQueryClient()
  const toast = useToast()
  const rafraichir = () => {
    invaliderApresPossession(queryClient)
    invaliderApresEnvie(queryClient)
  }

  return useMutation({
    mutationFn: async ({ ligne, arret }: { ligne: ToBuyLineDto; arret: Arret }): Promise<WishlistEntryResponse[]> => {
      if (arret !== 'WISH') {
        await setCollectorStatus(ligne.entityId, arret)
        return []
      }
      const envies = (await listWishlist()).filter((e) => e.entityId === ligne.entityId)
      for (const envie of envies) await removeFromWishlist(envie.id)
      return envies
    },
    onSuccess: (envies, { ligne, arret }) => {
      const annuler = async () => {
        try {
          if (arret === 'WISH') {
            // One refused (the whole series, when a volume is owned since) does not lose the others.
            let refus: unknown = null
            for (const e of envies) {
              await addToWishlist(e.variantId ? { entityId: e.entityId, variantId: e.variantId } : { entityId: e.entityId }).catch((cause) => (refus = cause))
            }
            if (refus) throw refus
          } else await setCollectorStatus(ligne.entityId, 'ONGOING')
        } catch (error) {
          toast(`Impossible d'annuler : ${(error as Error).message}`)
        } finally {
          rafraichir()
        }
      }
      const message = arret === 'PAUSED' ? `${ligne.title} en pause` : arret === 'DROPPED' ? `Tu ne suis plus ${ligne.title}` : `${ligne.title} : retiré de tes envies`
      toast(message, { label: 'Annuler', onAction: () => void annuler() })
    },
    onError: (error) => toast(`Impossible : ${error.message}`),
    onSettled: rafraichir,
  })
}
