import { useQueries, useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'
import { listEntityTypes } from '@/common/api/entityTypes'
import { getGeneralBoard, listTierLists } from '@/common/api/tierLists'
import { queryKeys } from '@/common/lib/queryKeys'
import { boardCounts } from '@/common/lib/tierListVisuals'
import type { EntityTypeDto } from '@/common/types/api'
import type { TierListDto } from '@/common/types/tierList'

const AUCUN_TYPE: EntityTypeDto[] = []
const AUCUNE_LISTE: TierListDto[] = []

/**
 * What the Classement view shows: the general ranking of each category, the
 * personal lists, and the category being ranked (`categorie` in the address).
 *
 * <p>The categories come from the rankings, not from the rooms of Collection:
 * the filters of the shelves ("Envies", a tag) must not take one away.
 */
export function useClassement() {
  const [parametres, setParametres] = useSearchParams()
  const entityTypesQuery = useQuery({ queryKey: queryKeys.entityTypes.all, queryFn: listEntityTypes })
  const entityTypes = entityTypesQuery.data ?? AUCUN_TYPE

  const boardQueries = useQueries({
    queries: entityTypes.map((t) => ({
      queryKey: queryKeys.tierLists.general(t.id),
      queryFn: () => getGeneralBoard(t.id),
    })),
  })
  const listsQueries = useQueries({
    queries: entityTypes.map((t) => ({
      queryKey: queryKeys.tierLists.custom(t.id),
      queryFn: () => listTierLists(t.id),
    })),
  })
  // The "all categories" lists belong to no category, so they are asked for separately.
  const crossUniverseQuery = useQuery({
    queryKey: queryKeys.tierLists.custom(null),
    queryFn: () => listTierLists(null),
  })

  const requetes = [entityTypesQuery, ...boardQueries, ...listsQueries, crossUniverseQuery]
  const univers = entityTypes
    .map((entityType, i) => ({
      entityType,
      board: boardQueries[i]?.data,
      counts: boardCounts(boardQueries[i]?.data),
      listes: listsQueries[i]?.data ?? AUCUNE_LISTE,
    }))
    .filter((u) => u.counts.total > 0 || u.listes.length > 0)
  // Nothing is chosen before everything is there: the first category to answer is not the first one.
  // A failed one that is read again must not hide the board on screen.
  const chargement = requetes.some((q) => q.isLoading && q.errorUpdateCount === 0)

  return {
    univers,
    choisi: chargement
      ? undefined
      : (univers.find((u) => u.entityType.id === parametres.get('categorie')) ?? univers[0]),
    choisir: (entityTypeId: string) =>
      setParametres((avant) => {
        const apres = new URLSearchParams(avant)
        apres.set('categorie', entityTypeId)
        return apres
      }),
    listesTransverses: crossUniverseQuery.data ?? AUCUNE_LISTE,
    chargement,
    erreur: requetes.find((q) => q.isError)?.error?.message ?? null,
  }
}
