import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { ApiError } from '@/common/api/client'
import { addFavorite, listFavorites, removeFavorite } from '@/common/api/share'
import { useToast } from '@/common/lib/toast'
import { queryKeys } from '@/common/lib/queryKeys'

/**
 * The works put first on the profile (2026-12-11), with the star of the work
 * page or from the profile itself. Same pattern as the follows: a brief
 * message with "Annuler", unless the change is already plain to see
 * (`silencieux`).
 *
 * The star answers at once, and the requests leave one at a time: quick taps
 * never pass the maximum because they crossed on the way.
 */
const SCOPE = { mutationKey: ['favoris'], scope: { id: 'favoris' } }

export function useFavoris({ enabled = true }: { enabled?: boolean } = {}) {
  const queryClient = useQueryClient()
  const toast = useToast()
  const navigate = useNavigate()
  const query = useQuery({ queryKey: queryKeys.favorites, queryFn: listFavorites, enabled })
  const favoris = query.data ?? []

  /** Before the request: in `onMutate`, a change would wait for the ones before it. */
  async function appliquer(changer: (ids: string[]) => string[]) {
    // Awaited: a cancelled read puts its old list back.
    await queryClient.cancelQueries({ queryKey: queryKeys.favorites })
    queryClient.setQueryData<string[]>(queryKeys.favorites, (ids) => ids && changer(ids))
  }

  /** Once, after the last of a series: it also puts back what the server refused. */
  function rafraichir() {
    if (queryClient.isMutating({ mutationKey: SCOPE.mutationKey }) > 1) return
    queryClient.invalidateQueries({ queryKey: queryKeys.favorites })
    queryClient.invalidateQueries({ queryKey: queryKeys.mySpace })
  }

  const ajouter = useMutation({
    ...SCOPE,
    mutationFn: ({ entityId, avant }: { entityId: string; silencieux?: boolean; avant?: string }) => addFavorite(entityId, avant),
    onSettled: rafraichir,
    onSuccess: (_rien, { entityId, silencieux }) => {
      if (silencieux) return
      toast('En favori : l’œuvre passe en tête de ton profil', {
        label: 'Annuler',
        onAction: () => retirer.mutate({ entityId, silencieux: true }),
      })
    },
    onError: (error) =>
      toast(
        `Impossible de mettre cette œuvre en favori : ${error.message}`,
        // Full: the way out is to take one out, on the profile.
        error instanceof ApiError && error.status === 409 ? { label: 'Mon profil', onAction: () => navigate('/profile') } : undefined,
      ),
  })

  const retirer = useMutation({
    ...SCOPE,
    /** `avant`: the favorite that followed it, so that undoing gives it its place back. */
    mutationFn: ({ entityId }: { entityId: string; silencieux?: boolean; avant?: string }) => removeFavorite(entityId),
    onSettled: rafraichir,
    onSuccess: (_rien, { entityId, silencieux, avant }) => {
      // `silencieux` = this removal IS the cancellation of an add: no loop of messages.
      if (silencieux) return
      toast('Retirée des favoris', { label: 'Annuler', onAction: () => ajouter.mutate({ entityId, silencieux: true, avant }) })
    },
    onError: (error) => toast(`Impossible de retirer ce favori : ${error.message}`),
  })

  return {
    /** Undefined until they are read. */
    ids: query.data,
    isPending: ajouter.isPending || retirer.isPending,
    estFavori: (entityId: string) => favoris.includes(entityId),
    async basculer(entityId: string, { silencieux }: { silencieux?: boolean } = {}) {
      if (favoris.includes(entityId)) {
        const avant = favoris[favoris.indexOf(entityId) + 1]
        await appliquer((ids) => ids.filter((id) => id !== entityId))
        retirer.mutate({ entityId, silencieux, avant })
      } else {
        await appliquer((ids) => [...ids, entityId])
        ajouter.mutate({ entityId, silencieux })
      }
    },
  }
}
