import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { listAllExperiences } from '@/common/api/experiences'
import { listEntityTypes } from '@/common/api/entityTypes'
import { listToBuy } from '@/common/api/purchases'
import { fetchCollectionSummary, fetchPocket, listWorks } from '@/common/api/works'
import { useNow } from '@/common/hooks/useNow'
import { queryKeys } from '@/common/lib/queryKeys'
import { composerAccueil } from './scene'
import { useIdees } from './useIdees'

/**
 * The data of the home page (lot 258). It waits for the works and what there
 * is to buy only; the experiences, the owned numbers and the ideas join when
 * they arrive, and their failure is said, not blocking.
 */
export function useAccueil() {
  const now = useNow()
  const oeuvres = useQuery({ queryKey: queryKeys.works.list, queryFn: listWorks })
  const aAcheter = useQuery({ queryKey: queryKeys.purchases.toBuy, queryFn: listToBuy })
  // Recorded on a detail page too: read again at each visit.
  const experiences = useQuery({ queryKey: queryKeys.allExperiences, queryFn: listAllExperiences, staleTime: 0 })
  const poche = useQuery({ queryKey: queryKeys.works.pocket, queryFn: fetchPocket, staleTime: 0 })
  const resume = useQuery({ queryKey: queryKeys.works.summary, queryFn: fetchCollectionSummary })
  const types = useQuery({ queryKey: queryKeys.entityTypes.all, queryFn: listEntityTypes })
  const { idees, enCours: ideesEnCours, sansIA: ideesSansIA, absence, enEchec, reessayer: reessayerIdees } = useIdees()

  const accueil = useMemo(
    () =>
      composerAccueil({
        oeuvres: oeuvres.data ?? [],
        experiences: experiences.data ?? null,
        aAcheter: aAcheter.data ?? [],
        poche: poche.data ?? [],
        idees,
        types: types.data ?? [],
        now,
      }),
    [oeuvres.data, experiences.data, aAcheter.data, poche.data, idees, types.data, now],
  )

  return {
    accueil,
    types: types.data ?? [],
    total: resume.data?.totalObjects ?? null,
    chargement: oeuvres.isPending || aAcheter.isPending,
    erreur: oeuvres.error ?? aAcheter.error,
    reessayer: () => {
      void oeuvres.refetch()
      void aAcheter.refetch()
    },
    reessaiEnCours: oeuvres.isFetching || aAcheter.isFetching,
    ideesEnCours,
    ideesSansIA,
    ideesAbsentes: absence,
    ideesEnEchec: enEchec,
    reessayerIdees,
    /** What one lived or owns, number by number: the page still stands without it, and says so. */
    incomplet: experiences.isError || poche.isError || types.isError,
  }
}
