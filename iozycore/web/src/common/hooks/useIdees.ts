import { useMemo, useRef } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { dismissIdea, fetchRecommendations, takeIdeaBack, type LovedWorkDto, type RecommendationsDto } from '@/common/api/home'
import { useAuth } from '@/common/hooks/useAuth'
import { queryKeys } from '@/common/lib/queryKeys'
import { useToast } from '@/common/lib/toast'

export type Idee = RecommendationsDto['items'][number]

/** Below this many works, the home page first asks what one has. */
export const NEWCOMER = 3

const CLE = 'iozycore.recommandations.v5'

const NONE: LovedWorkDto[] = []

interface Gardees {
  jour: string
  compte: string | null
  works: number
  donnees: RecommendationsDto
}

/**
 * The ideas kept for the day in this browser: asking again costs a model call and several searches.
 * They belong to one account: their reasons name its works, so another account drops them.
 */
function duJour(compteId: string | null, works: number | undefined): RecommendationsDto | undefined {
  try {
    const lu = JSON.parse(window.localStorage.getItem(CLE) ?? 'null') as Gardees | null
    if (lu && lu.compte !== compteId) {
      window.localStorage.removeItem(CLE)
      return undefined
    }
    return lu && lu.jour === new Date().toDateString() && lu.works === works && lu.donnees.items.length > 0 ? lu.donnees : undefined
  } catch {
    return undefined
  }
}

function garder(compte: string | null, works: number, donnees: RecommendationsDto): void {
  try {
    window.localStorage.setItem(CLE, JSON.stringify({ jour: new Date().toDateString(), compte, works, donnees } satisfies Gardees))
  } catch {
    // No storage (private window): the ideas are simply asked again next time.
  }
}

/**
 * The ideas "pour toi": works the account does not own and may like (the readers
 * or a model propose them, a catalog source confirms each one). The server prepares
 * them once a day; before that, 30 to 45 s when games are owned. When none
 * come, `absence` says why (the server's note, or a failed request).
 *
 * @param works how many works are owned, up to the few that change everything:
 *   the first ones ask for new ideas at once, the next ones wait for tomorrow.
 *   undefined while it is not known.
 */
export function useIdees(works: number | undefined) {
  const { estInvite, compte } = useAuth()
  const compteId = compte?.id ?? null
  const queryClient = useQueryClient()
  const toast = useToast()
  const key = [...queryKeys.home.recommendations, compteId, works]
  // A list asked before a "Pas pour moi" can arrive after it.
  const dismissed = useRef(new Set<string>())
  const idees = useQuery({
    queryKey: key,
    queryFn: async () => {
      const answer = await fetchRecommendations()
      const donnees = { ...answer, items: answer.items.filter((i) => !dismissed.current.has(`${compteId} ${i.title}`)) }
      if (donnees.items.length > 0) garder(compteId, works!, donnees)
      return donnees
    },
    initialData: () => duJour(compteId, works),
    // The ideas of one work less stay on screen while the new ones come, for the same account only.
    placeholderData: (before, query) => (query?.queryKey[2] === compteId ? before : undefined),
    staleTime: Infinity,
    retry: false,
    enabled: !estInvite && !!works,
  })
  const items = idees.data?.items
  // The same array while the data does not change: the page is composed again only when it must.
  const liste = useMemo<Idee[]>(() => (works ? (items ?? []) : []), [items, works])

  function change(update: (items: Idee[]) => Idee[]) {
    const now = queryClient.getQueryData<RecommendationsDto>(key) ?? idees.data
    if (!now) return
    const apply = (list: RecommendationsDto) => ({ ...list, items: update(list.items) })
    // The lists kept for another number of works too.
    queryClient.setQueriesData<RecommendationsDto>({ queryKey: [...queryKeys.home.recommendations, compteId] }, (kept) => kept && apply(kept))
    const next = apply(now)
    queryClient.setQueryData(key, next)
    garder(compteId, works!, next)
  }

  /** "Pas pour moi": gone at once, and the server does not propose it again. */
  function dismiss(idea: Idee) {
    const at = Math.max(liste.indexOf(idea), 0)
    const mark = `${compteId} ${idea.title}`
    dismissed.current.add(mark)
    const putBack = () => {
      dismissed.current.delete(mark)
      change((all) => (all.some((i) => i.title === idea.title) ? all : [...all.slice(0, at), idea, ...all.slice(at)]))
    }
    change((all) => all.filter((i) => i.title !== idea.title))
    const written = dismissIdea(idea.title)
    written.catch((error: Error) => {
      putBack()
      toast(`Impossible de l’écarter : ${error.message}`)
    })
    toast(`${idea.title} : écarté`, {
      label: 'Annuler',
      onAction: async () => {
        await written
        await takeIdeaBack(idea.title)
        putBack()
      },
    })
  }

  const absence = idees.isFetching
    ? null
    : idees.isError
      ? 'Les idées du jour n’ont pas pu être chargées.'
      : idees.data && idees.data.items.length === 0
        ? idees.data.note
        : null
  return {
    idees: liste,
    loved: idees.data?.loved ?? NONE,
    enCours: idees.isFetching,
    sansIA: idees.data?.ai === false,
    absence,
    enEchec: idees.isError,
    reessayer: () => void idees.refetch(),
    dismiss,
  }
}
