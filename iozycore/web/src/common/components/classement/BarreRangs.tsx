import { useEffect, useRef } from 'react'
import { CornerUpLeft, SkipForward, Trash2, X } from 'lucide-react'
import { ErrorBanner } from '@/common/components/ErrorBanner'
import { TierBadge } from '@/common/components/TierBadge'
import { RANKS, type Rank } from '@/common/types/tierList'

const BOUTON = 'flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-textDim hover:bg-rowHover hover:text-textPrimary'

/**
 * The ranks of a board, for the chosen cover (A-26, "Choisir, puis agir"):
 * fixed at the bottom, the board stays in sight and in reach. Shared by the
 * general ranking and the personal lists. The letters S-F rank, Escape closes.
 */
export function BarreRangs({
  titre,
  activeRanks,
  currentRank,
  enCours,
  onSelect,
  onClose,
  progress = null,
  onSkip,
  onRemoveFromList,
  error = null,
}: {
  titre: string
  activeRanks: Rank[]
  currentRank: Rank | null
  /** A rank is being saved: a second press would skip a work of the queue. */
  enCours: boolean
  onSelect: (rank: Rank | null) => void
  onClose: () => void
  /** "Classer rapidement" only: position in the queue (1-indexed). */
  progress?: { current: number; total: number } | null
  /** "Classer rapidement" only: next work, this one stays unranked. */
  onSkip?: () => void
  /** Personal list only: out of the list, not just unranked. */
  onRemoveFromList?: () => void
  error?: string | null
}) {
  const barre = useRef<HTMLDivElement>(null)

  // The board comes before the bar in the page: without this, the keyboard would cross every cover to reach the ranks.
  useEffect(() => {
    const avant = document.activeElement
    barre.current?.focus({ preventScroll: true })
    return () => {
      if (avant instanceof HTMLElement && avant.isConnected) avant.focus({ preventScroll: true })
    }
  }, [])

  useEffect(() => {
    const surTouche = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return
      // Not modal: a field of the page, or the palette, may be taking these letters.
      if (event.target instanceof HTMLElement && event.target.closest('input, textarea, [role="dialog"]')) return
      if (event.key === 'Escape') return onClose()
      const rang = activeRanks.find((r) => r === event.key.toUpperCase())
      if (rang && !enCours) onSelect(rang)
    }
    window.addEventListener('keydown', surTouche)
    return () => window.removeEventListener('keydown', surTouche)
  }, [activeRanks, enCours, onSelect, onClose])

  return (
    <div
      ref={barre}
      role="region"
      aria-label={`Rang de ${titre}`}
      tabIndex={-1}
      className="barre-verre fixed inset-x-3 bottom-24 z-40 mx-auto flex w-fit max-w-full flex-col gap-2 rounded-[30px] p-2 shadow-token-sm ring-1 ring-ligneVerre outline-none lg:bottom-8"
    >
      {error && (
        <div role="alert">
          <ErrorBanner message={error} />
        </div>
      )}
      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 sm:flex-nowrap">
        <p className="min-w-0 flex-1 truncate pl-3 text-sm font-bold text-textPrimary sm:max-w-60" aria-live="polite">
          {progress && (
            <span className="font-medium text-textDim tabular-nums">
              {progress.current} / {progress.total} ·{' '}
            </span>
          )}
          {titre}
        </p>
        <div className="order-last flex w-full justify-center gap-1 sm:order-none sm:w-auto sm:gap-2">
          {RANKS.filter((r) => activeRanks.includes(r)).map((rank) => (
            <button
              key={rank}
              type="button"
              onClick={() => onSelect(rank)}
              disabled={enCours}
              aria-pressed={currentRank === rank}
              className={`rounded-full transition-transform hover:-translate-y-0.5 ${
                currentRank === rank ? 'ring-2 ring-textPrimary ring-offset-2 ring-offset-background' : ''
              }`}
            >
              <TierBadge rank={rank} size="barre" />
            </button>
          ))}
        </div>
        <div className="flex">
          {currentRank && (
            <button type="button" onClick={() => onSelect(null)} disabled={enCours} aria-label="Retirer le classement" title="Retirer le classement" className={BOUTON}>
              <CornerUpLeft size={18} />
            </button>
          )}
          {onRemoveFromList && (
            <button type="button" onClick={onRemoveFromList} disabled={enCours} aria-label="Retirer de cette Tier List" title="Retirer de cette Tier List" className={BOUTON}>
              <Trash2 size={18} />
            </button>
          )}
          {onSkip && (
            <button type="button" onClick={onSkip} disabled={enCours} aria-label="Passer cette œuvre" title="Passer cette œuvre" className={BOUTON}>
              <SkipForward size={18} />
            </button>
          )}
          <button type="button" onClick={onClose} aria-label="Fermer" className={BOUTON}>
            <X size={18} />
          </button>
        </div>
      </div>
    </div>
  )
}
