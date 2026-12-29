import { useState } from 'react'
import { TierBadge } from '@/common/components/TierBadge'
import { RANKS, type Rank, type TierListEntryDto } from '@/common/types/tierList'
import { TuileClassement } from './TuileClassement'

/**
 * The board of a personal list, pure presentation: "À classer" first, then one
 * row per rank. A click chooses a cover, the parent shows its BarreRangs.
 *
 * <p>Drag and drop comes IN ADDITION, never instead: the HTML5 drag API
 * ignores touch, so click and keyboard are enough to do everything.
 */
export function TierBoard({
  ranked,
  unranked,
  activeRanks,
  selectedId,
  onSelectEntry,
  onDropEntry,
}: {
  ranked: Partial<Record<Rank, TierListEntryDto[]>>
  unranked: TierListEntryDto[]
  activeRanks: Rank[]
  /** The chosen cover, the one the rank bar speaks about. */
  selectedId?: string
  onSelectEntry: (entry: TierListEntryDto) => void
  /** `null` as a rank = brought back to "À classer". */
  onDropEntry: (entry: TierListEntryDto, rank: Rank | null) => void
}) {
  // Kept here rather than read from dataTransfer, which is not readable during dragover (HTML spec).
  const [draggedEntry, setDraggedEntry] = useState<TierListEntryDto | null>(null)
  // undefined = no row under the cover; null = the "À classer" row.
  const [hoveredRank, setHoveredRank] = useState<Rank | null | undefined>(undefined)

  // "À classer" stays even when empty: it is where a cover is dropped to lose its rank.
  const rangees = [
    { rank: null, entries: unranked },
    ...RANKS.filter((r) => activeRanks.includes(r)).map((rank) => ({ rank, entries: ranked[rank] ?? [] })),
  ]

  return (
    // The last rows scroll clear of the rank bar.
    <ul className={`flex flex-col gap-1 ${selectedId ? 'pb-32 lg:pb-16' : ''}`}>
      {rangees.map(({ rank, entries }) => (
        <li
          key={rank ?? 'a-classer'}
          onDragOver={(e) => {
            e.preventDefault()
            setHoveredRank(rank)
          }}
          onDragLeave={() => setHoveredRank((current) => (current === rank ? undefined : current))}
          onDrop={(e) => {
            e.preventDefault()
            setHoveredRank(undefined)
            setDraggedEntry(null)
            // Dropped where it already is: nothing to save.
            if (draggedEntry && draggedEntry.rank !== rank) onDropEntry(draggedEntry, rank)
          }}
          className={`grid min-h-[84px] grid-cols-[52px_minmax(0,1fr)] transition-colors lg:min-h-[124px] lg:grid-cols-[84px_minmax(0,1fr)] ${
            hoveredRank === rank ? 'bg-accentTint' : ''
          }`}
        >
          {rank ? (
            <TierBadge rank={rank} size="rangee" />
          ) : (
            <span className="surtitre flex items-center justify-center border border-dashed border-lineStrong text-center text-textDim max-lg:text-[10px] max-lg:tracking-normal">
              À classer
            </span>
          )}
          <div className="ml-3 flex flex-wrap items-center gap-2 border-b border-ligneVerre py-2.5 lg:ml-4 lg:gap-2.5">
            {entries.map((entry) => (
                <TuileClassement
                  key={entry.entityId}
                  titre={entry.title}
                  jaquette={entry.coverImageUrl}
                  choisie={entry.entityId === selectedId}
                  onClick={() => onSelectEntry(entry)}
                  // The rank is part of the name: nothing else ties the tile to its row for whoever does not see the layout.
                  aria-label={`${entry.title}, ${rank ? `rang ${rank}` : 'non classée'}`}
                  draggable
                  onDragStart={(e) => {
                    setDraggedEntry(entry)
                    // Firefox only starts a drag with a non-empty dataTransfer.
                    e.dataTransfer.setData('text/plain', entry.entityId)
                    e.dataTransfer.effectAllowed = 'move'
                  }}
                  onDragEnd={() => {
                    setDraggedEntry(null)
                    setHoveredRank(undefined)
                  }}
                  className={`h-[72px] lg:h-[102px] ${draggedEntry?.entityId === entry.entityId ? 'opacity-40' : ''}`}
                />
            ))}
          </div>
        </li>
      ))}
    </ul>
  )
}
