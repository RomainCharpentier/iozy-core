import { useMutation, useQueryClient } from '@tanstack/react-query'
import { excludeElement, includeElement } from '@/common/api/works'
import { invaliderApresPossession } from '@/common/lib/invalidations'
import { useToast } from '@/common/lib/toast'

/**
 * "Pas ce tome" and its way back: an excluded element stays on the page of
 * its work, but is never counted as missing, so it leaves "Mes manques". The
 * message offers a real "Annuler"; later, the folded "Écartés" of its type
 * takes it back.
 */
export function useEcarter() {
  const queryClient = useQueryClient()
  const toast = useToast()

  const reprendre = useMutation({
    mutationFn: async (elements: { entityId: string; key: string }[]) => {
      for (const e of elements) await includeElement(e.entityId, e.key)
    },
    onError: (error) => toast(`Impossible de le reprendre : ${error.message}`),
    onSettled: () => invaliderApresPossession(queryClient),
  })

  const ecarter = useMutation({
    mutationFn: async ({ entityId, keys }: { entityId: string; titre: string; keys: string[] }) => {
      for (const key of keys) await excludeElement(entityId, key)
    },
    onSuccess: (_r, { entityId, titre, keys }) => {
      const n = keys.length
      toast(`${titre} : ${n} écarté${n > 1 ? 's' : ''}`, {
        label: 'Annuler',
        onAction: () => reprendre.mutate(keys.map((key) => ({ entityId, key }))),
      })
    },
    onError: (error) => toast(`Impossible de l’écarter : ${error.message}`),
    onSettled: () => invaliderApresPossession(queryClient),
  })

  return { ecarter, reprendre }
}
