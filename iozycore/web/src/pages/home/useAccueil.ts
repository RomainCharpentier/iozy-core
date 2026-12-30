import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { listAllExperiences } from '@/common/api/experiences'
import { listEntityTypes } from '@/common/api/entityTypes'
import { listWorks } from '@/common/api/works'
import { queryKeys } from '@/common/lib/queryKeys'
import { composeHome } from './composeHome'
import { NEWCOMER, useIdees } from '@/common/hooks/useIdees'

/**
 * The data of the home page. It waits for the works and the categories only;
 * the ratings and the ideas join when they arrive, and their failure is said, not blocking.
 */
export function useAccueil() {
  const works = useQuery({ queryKey: queryKeys.works.list, queryFn: listWorks })
  const types = useQuery({ queryKey: queryKeys.entityTypes.all, queryFn: listEntityTypes })
  // Recorded on a detail page too: read again at each visit.
  const experiences = useQuery({ queryKey: queryKeys.allExperiences, queryFn: listAllExperiences, staleTime: 0 })
  const owned = works.data?.filter((w) => w.ownedCount > 0).length
  const ideas = useIdees(owned === undefined ? undefined : Math.min(owned, NEWCOMER))

  const home = useMemo(
    () => composeHome({ works: works.data ?? [], experiences: experiences.data ?? [], ideas: ideas.idees, loved: ideas.loved, types: types.data ?? [] }),
    [works.data, experiences.data, ideas.idees, ideas.loved, types.data],
  )

  return {
    home,
    ideas,
    types: types.data ?? [],
    chargement: works.isPending || types.isPending,
    erreur: works.error ?? types.error,
    reessayer: () => {
      if (works.isError) void works.refetch()
      if (types.isError) void types.refetch()
    },
    reessaiEnCours: works.isFetching || types.isFetching,
    /** What one rated or is reading: the page still stands without it, and says so. */
    incomplet: experiences.isError,
  }
}
