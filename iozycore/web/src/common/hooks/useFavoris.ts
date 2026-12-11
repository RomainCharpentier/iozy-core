import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { addFavorite, listFavorites, removeFavorite } from '@/common/api/share'
import { useToast } from '@/common/lib/toast'
import { queryKeys } from '@/common/lib/queryKeys'

/**
 * The works put first on the profile (2026-12-11), with the star of the work
 * page. Same pattern as the follows: a brief message with "Annuler".
 */
export function useFavoris({ enabled = true }: { enabled?: boolean } = {}) {
  const queryClient = useQueryClient()
  const toast = useToast()
  const query = useQuery({ queryKey: queryKeys.favorites, queryFn: listFavorites, enabled })
  const favoris = query.data ?? []

  function rafraichir() {
    queryClient.invalidateQueries({ queryKey: queryKeys.favorites })
    queryClient.invalidateQueries({ queryKey: queryKeys.mySpace })
  }

  const ajouter = useMutation({
    mutationFn: ({ entityId }: { entityId: string; silencieux?: boolean }) => addFavorite(entityId),
    onSuccess: (_rien, { entityId, silencieux }) => {
      rafraichir()
      if (silencieux) return
      toast('En favori : l’œuvre passe en tête de ton profil', {
        label: 'Annuler',
        onAction: () => retirer.mutate({ entityId, silencieux: true }),
      })
    },
    onError: (error) => toast(`Impossible de mettre cette œuvre en favori : ${error.message}`),
  })

  const retirer = useMutation({
    mutationFn: ({ entityId }: { entityId: string; silencieux?: boolean }) => removeFavorite(entityId),
    onSuccess: (_rien, { entityId, silencieux }) => {
      rafraichir()
      // `silencieux` = this removal IS the cancellation of an add: no loop of messages.
      if (silencieux) return
      toast('Retirée des favoris', { label: 'Annuler', onAction: () => ajouter.mutate({ entityId, silencieux: true }) })
    },
    onError: (error) => toast(`Impossible de retirer ce favori : ${error.message}`),
  })

  return {
    isPending: ajouter.isPending || retirer.isPending,
    estFavori: (entityId: string) => favoris.includes(entityId),
    basculer(entityId: string) {
      if (favoris.includes(entityId)) retirer.mutate({ entityId })
      else ajouter.mutate({ entityId })
    },
  }
}
