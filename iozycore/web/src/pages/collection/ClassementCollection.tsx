import { useEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { Zap } from 'lucide-react'
import { getGeneralBoard, listTierLists, setGeneralRank } from '@/common/api/tierLists'
import type { EntityTypeDto } from '@/common/types/api'
import { queryKeys } from '@/common/lib/queryKeys'
import { ErrorBanner } from '@/common/components/ErrorBanner'
import { Squelette } from '@/common/components/Squelette'
import { TierBoard } from '@/common/components/classement/TierBoard'
import { TierPicker } from '@/common/components/TierPicker'
import { useQuickRank } from '@/common/hooks/useQuickRank'
import { RANKS, type Rank, type TierListEntryDto } from '@/common/types/tierList'

/**
 * The Classement view of Collection (A-26): the general ranking of one
 * category, chosen by a pill, with the full S-F scale. Choose a cover, then a
 * rank: no drag is needed. The personal lists stay, one pill each, on their own
 * page (R8, 2026-12-14). The category is in the address (`categorie`).
 */
export function ClassementCollection({ categories }: { categories: EntityTypeDto[] }) {
  const [parametres, setParametres] = useSearchParams()
  const entityTypeId = categories.find((c) => c.id === parametres.get('categorie'))?.id ?? categories[0]?.id
  const queryClient = useQueryClient()
  const [activeEntry, setActiveEntry] = useState<TierListEntryDto | null>(null)
  const quickRank = useQuickRank()

  const boardQuery = useQuery({
    queryKey: queryKeys.tierLists.general(entityTypeId ?? ''),
    queryFn: () => getGeneralBoard(entityTypeId!),
    enabled: entityTypeId !== undefined,
  })
  const listesQuery = useQuery({
    queryKey: queryKeys.tierLists.custom(entityTypeId ?? null),
    queryFn: () => listTierLists(entityTypeId!),
    enabled: entityTypeId !== undefined,
  })
  const listesTransversesQuery = useQuery({ queryKey: queryKeys.tierLists.custom(null), queryFn: () => listTierLists(null) })
  const listes = [...(listesQuery.data ?? []), ...(listesTransversesQuery.data ?? [])]

  // "Classer rapidement" asked from elsewhere starts once the data is there, once per mount.
  const requestedQuickRank = (useLocation().state as { quickRank?: boolean } | null)?.quickRank === true
  const autoStarted = useRef(false)
  const unranked = boardQuery.data?.unranked
  const startQuickRank = quickRank.start
  useEffect(() => {
    if (!requestedQuickRank || autoStarted.current || !unranked || unranked.length === 0) return
    autoStarted.current = true
    startQuickRank(unranked)
  }, [requestedQuickRank, unranked, startQuickRank])

  const rankMutation = useMutation({
    mutationFn: ({ entityId, rank }: { entityId: string; rank: Rank | null }) => setGeneralRank(entityId, rank),
    onSuccess: (_result, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.tierLists.general(entityTypeId!) })
      queryClient.invalidateQueries({ queryKey: queryKeys.tierLists.entitySummary(variables.entityId) })
      // In quick ranking, the picker stays open on the next work of the queue.
      if (quickRank.isActive) quickRank.next()
      else setActiveEntry(null)
    },
  })

  const choisirCategorie = (id: string) =>
    setParametres((avant) => {
      const apres = new URLSearchParams(avant)
      apres.set('categorie', id)
      return apres
    })

  const selectedEntry = quickRank.isActive ? quickRank.current : activeEntry
  const pastille = (actif: boolean) =>
    `inline-flex min-h-11 items-center rounded-full px-4 text-secondaire whitespace-nowrap transition-colors ${
      actif ? 'bg-surface font-semibold text-textPrimary shadow-token-sm' : 'text-faint hover:text-textPrimary'
    }`

  return (
    <div className="mt-3 flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <nav aria-label="Catégorie" className="flex flex-wrap items-center gap-1 rounded-full bg-softBtn p-1">
          {categories.map((categorie) => (
            <button
              key={categorie.id}
              type="button"
              aria-pressed={categorie.id === entityTypeId}
              onClick={() => choisirCategorie(categorie.id)}
              className={pastille(categorie.id === entityTypeId)}
            >
              {categorie.label}
            </button>
          ))}
        </nav>
        {listes.map((liste) => (
          <Link key={liste.id} to={`/tier-lists/${liste.id}`} className={`${pastille(false)} border border-line`}>
            {liste.name}
          </Link>
        ))}
        {boardQuery.data && boardQuery.data.unranked.length > 0 && (
          <button type="button" onClick={() => quickRank.start(boardQuery.data.unranked)} className="btn-primaire ml-auto shrink-0">
            <Zap size={15} />
            Classer rapidement ({boardQuery.data.unranked.length})
          </button>
        )}
      </div>

      {boardQuery.isError && <ErrorBanner message={boardQuery.error.message} />}
      {boardQuery.isLoading && <Squelette lignes={3} />}
      {rankMutation.isError && <ErrorBanner message={rankMutation.error.message} />}

      {boardQuery.data && (
        <TierBoard
          ranked={boardQuery.data.ranked}
          unranked={boardQuery.data.unranked}
          activeRanks={RANKS}
          onSelectEntry={setActiveEntry}
          onDropEntry={(entry, rank) => rankMutation.mutate({ entityId: entry.entityId, rank })}
        />
      )}

      {selectedEntry && (
        <TierPicker
          open
          onClose={() => {
            quickRank.stop()
            setActiveEntry(null)
          }}
          title={selectedEntry.title}
          coverImageUrl={selectedEntry.coverImageUrl}
          activeRanks={RANKS}
          currentRank={selectedEntry.rank}
          onSelect={(rank) => rankMutation.mutate({ entityId: selectedEntry.entityId, rank })}
          progress={quickRank.progress}
          onSkip={quickRank.isActive ? quickRank.next : undefined}
        />
      )}
    </div>
  )
}
