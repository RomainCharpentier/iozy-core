import { useQueries, useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'
import { listAllExperiences } from '@/common/api/experiences'
import { listTierLists } from '@/common/api/tierLists'
import { coverImageUrlFrom } from '@/common/lib/coverImage'
import { ratingsOf } from '@/common/lib/experiences'
import { queryKeys } from '@/common/lib/queryKeys'
import type { TierListDto } from '@/common/types/tierList'
import { useDonneesCollection } from './useDonneesCollection'

const AUCUNE_LISTE: TierListDto[] = []

export interface OeuvreNotee {
  entityId: string
  title: string
  coverImageUrl: string | null
  note: number | null
}

/**
 * What the Classement view shows (owner, 2026-12-29): in each category, the works
 * by my rating, then those owned that have none; the personal lists; and the
 * category on screen (`categorie` in the address).
 *
 * <p>A work sold keeps its place: the opinion stays. The filters of the shelves
 * ("Envies", a tag) take no category away.
 */
export function useClassement() {
  const [parametres, setParametres] = useSearchParams()
  const donnees = useDonneesCollection()
  const experiences = useQuery({ queryKey: queryKeys.allExperiences, queryFn: listAllExperiences })
  const listsQueries = useQueries({
    queries: donnees.entityTypes.map((t) => ({
      queryKey: queryKeys.tierLists.custom(t.id),
      queryFn: () => listTierLists(t.id),
    })),
  })
  // The "all categories" lists belong to no category, so they are asked for separately.
  const crossUniverseQuery = useQuery({
    queryKey: queryKeys.tierLists.custom(null),
    queryFn: () => listTierLists(null),
  })

  const requetes = [experiences, ...listsQueries, crossUniverseQuery]
  // Nothing is chosen before everything is there: the first category to answer is not the first one.
  // A failed one that is read again must not hide the board on screen.
  const chargement = donnees.chargement || donnees.typesEnAttente || requetes.some((q) => q.isLoading && q.errorUpdateCount === 0)
  // Without the ratings, everything would look not rated.
  const pret = !chargement && donnees.typesLus && donnees.listeChargee && experiences.data !== undefined

  const notes = ratingsOf(experiences.data ?? [])
  const possedees = new Set(donnees.ownerships.filter((o) => o.status === 'OWNED').map((o) => o.entityId))
  const univers = !pret ? [] : donnees.entityTypes
    .map((entityType, i) => {
      const oeuvres = donnees.entities
        .filter((e) => e.entityTypeId === entityType.id)
        .map((e): OeuvreNotee => ({ entityId: e.id, title: e.title, coverImageUrl: coverImageUrlFrom(e.attributes), note: notes.get(e.id) ?? null }))
        .sort((a, b) => a.title.localeCompare(b.title, 'fr', { numeric: true }))
      const notees = oeuvres.filter((o) => o.note !== null)
      return {
        entityType,
        parNote: [...new Set(notees.map((o) => o.note!))]
          .sort((a, b) => b - a)
          .map((note): [number, OeuvreNotee[]] => [note, notees.filter((o) => o.note === note)]),
        // A rating lives on an experience: a category that keeps none asks for none.
        aNoter: entityType.allowedExperienceTypes.length > 0 ? oeuvres.filter((o) => o.note === null && possedees.has(o.entityId)) : [],
        notees: notees.length,
        listes: listsQueries[i]?.data ?? AUCUNE_LISTE,
      }
    })
    .filter((u) => u.notees + u.aNoter.length + u.listes.length > 0)

  const choisi = univers.find((u) => u.entityType.id === parametres.get('categorie')) ?? univers[0]

  return {
    univers,
    choisi,
    choisir: (entityTypeId: string) =>
      setParametres((avant) => {
        const apres = new URLSearchParams(avant)
        apres.set('categorie', entityTypeId)
        return apres
      }),
    /** Those of the category, then those of all. Without a category on screen, every list stays in reach. */
    listes: [...(choisi ? choisi.listes : listsQueries.flatMap((q) => q.data ?? AUCUNE_LISTE)), ...(crossUniverseQuery.data ?? AUCUNE_LISTE)],
    chargement,
    /** Everything was read: nothing to show then means that there is nothing. */
    pret,
    /** The failures of the collection itself are said by the page (see ShelfPage). */
    erreur: requetes.find((q) => q.isError)?.error?.message ?? null,
  }
}
