import { CornerUpLeft, Trash2 } from 'lucide-react'
import { TierBadge } from '@/common/components/TierBadge'
import { RANKS, type Rank } from '@/common/types/tierList'
import { BarreChoix, BOUTON_BARRE } from './BarreChoix'

/** The ranks of a personal list, for the chosen cover (see BarreChoix). The letters S-F rank. */
export function BarreRangs({
  titre,
  activeRanks,
  currentRank,
  enCours,
  onSelect,
  onClose,
  progress,
  onSkip,
  onRemoveFromList,
  error,
}: {
  titre: string
  activeRanks: Rank[]
  currentRank: Rank | null
  enCours: boolean
  onSelect: (rank: Rank | null) => void
  onClose: () => void
  progress?: { current: number; total: number } | null
  onSkip?: () => void
  /** Out of the list, not just unranked. */
  onRemoveFromList: () => void
  error?: string | null
}) {
  return (
    <BarreChoix
      libelle={`Rang de ${titre}`}
      titre={titre}
      progress={progress}
      error={error}
      enCours={enCours}
      onTouche={(touche) => {
        const rang = activeRanks.find((r) => r === touche.toUpperCase())
        if (rang) onSelect(rang)
      }}
      onSkip={onSkip}
      onClose={onClose}
      actions={
        <>
          {currentRank && (
            <button type="button" onClick={() => onSelect(null)} disabled={enCours} aria-label="Retirer le classement" title="Retirer le classement" className={BOUTON_BARRE}>
              <CornerUpLeft size={18} />
            </button>
          )}
          <button type="button" onClick={onRemoveFromList} disabled={enCours} aria-label="Retirer de ce classement" title="Retirer de ce classement" className={BOUTON_BARRE}>
            <Trash2 size={18} />
          </button>
        </>
      }
    >
      <div className="order-last flex w-full justify-center gap-1 sm:gap-2 lg:order-none lg:w-auto">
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
    </BarreChoix>
  )
}
