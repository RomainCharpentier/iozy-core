import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ListOrdered, Zap } from 'lucide-react'
import { setGeneralRank } from '@/common/api/tierLists'
import { queryKeys } from '@/common/lib/queryKeys'
import { ErrorBanner } from '@/common/components/ErrorBanner'
import { EtatVide } from '@/common/components/EtatVide'
import { Squelette } from '@/common/components/Squelette'
import { BarreRangs } from '@/common/components/classement/BarreRangs'
import { TierBoard } from '@/common/components/classement/TierBoard'
import { useQuickRank } from '@/common/hooks/useQuickRank'
import { RANKS, type GeneralBoardDto, type Rank, type TierListEntryDto } from '@/common/types/tierList'
import { useClassement } from './useClassement'

/**
 * The Classement view of Collection (A-26): the general ranking of one
 * category, with the full S-F scale. Choose a cover, then a rank in the bar at
 * the bottom: no drag is needed. The category is in the address.
 */
export function ClassementCollection() {
  const { choisi, chargement, erreur } = useClassement()
  return (
    <div className="flex flex-col gap-4">
      {erreur && <ErrorBanner message={erreur} />}
      {chargement && <Squelette lignes={3} />}
      {!chargement && !erreur && !choisi && <EtatVide icone={ListOrdered} titre="Rien à classer pour l'instant" />}
      {/* One board per category: the cover chosen in one means nothing in the next. */}
      {choisi?.board && <Tableau key={choisi.entityType.id} entityTypeId={choisi.entityType.id} board={choisi.board} />}
    </div>
  )
}

function Tableau({ entityTypeId, board }: { entityTypeId: string; board: GeneralBoardDto }) {
  const queryClient = useQueryClient()
  const [activeEntry, setActiveEntry] = useState<TierListEntryDto | null>(null)
  const quickRank = useQuickRank()

  const rankMutation = useMutation({
    mutationFn: ({ entityId, rank }: { entityId: string; rank: Rank | null }) => setGeneralRank(entityId, rank),
    onSuccess: (_result, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.tierLists.general(entityTypeId) })
      queryClient.invalidateQueries({ queryKey: queryKeys.tierLists.entitySummary(variables.entityId) })
      // In quick ranking, the bar stays open on the next work of the queue.
      if (quickRank.isActive) quickRank.next()
      else setActiveEntry(null)
    },
  })

  const selectedEntry = quickRank.isActive ? quickRank.current : activeEntry

  return (
    <>
      {board.unranked.length > 1 && (
        <button
          type="button"
          onClick={() => {
            rankMutation.reset()
            quickRank.start(board.unranked)
          }}
          className="btn-secondaire self-end"
        >
          <Zap size={15} />
          Classer rapidement
        </button>
      )}

      {/* A failed drag has no bar to show its error: it shows here. */}
      {!selectedEntry && rankMutation.isError && <ErrorBanner message={rankMutation.error.message} />}

      <TierBoard
        ranked={board.ranked}
        unranked={board.unranked}
        activeRanks={RANKS}
        selectedId={selectedEntry?.entityId}
        onSelectEntry={(entry) => {
          rankMutation.reset()
          quickRank.stop()
          setActiveEntry(entry)
        }}
        onDropEntry={(entry, rank) => rankMutation.mutate({ entityId: entry.entityId, rank })}
      />

      {selectedEntry && (
        <BarreRangs
          titre={selectedEntry.title}
          activeRanks={RANKS}
          currentRank={selectedEntry.rank}
          enCours={rankMutation.isPending}
          onSelect={(rank) => rankMutation.mutate({ entityId: selectedEntry.entityId, rank })}
          onClose={() => {
            rankMutation.reset()
            quickRank.stop()
            setActiveEntry(null)
          }}
          progress={quickRank.progress}
          onSkip={
            quickRank.isActive
              ? () => {
                  rankMutation.reset()
                  quickRank.next()
                }
              : undefined
          }
          error={rankMutation.error?.message}
        />
      )}
    </>
  )
}
