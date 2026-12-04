import { Link } from 'react-router-dom'
import { Check } from 'lucide-react'
import { Jaquette } from '@/common/components/Jaquette'
import { getEntityTypeVisual } from '@/common/lib/entityTypeVisuals'
import { formaterEuros } from '@/common/lib/formats'
import { titreLigne } from '@/common/lib/libellesAchat'
import type { EntityTypeDto, ToBuyLineDto } from '@/common/types/api'
import { BandeDeDos } from './BandeDeDos'

/**
 * One thing to buy (maquette `a-acheter.html`): a round to choose it, its
 * cover, what it is, why it is there, where the series stands, and its price
 * on the right.
 *
 * <p>A tap on the round only chooses (A-22): the gesture is in the bar at the
 * bottom of the page. A tap on the rest opens the work. A guest, who cannot
 * write, has no round.
 */
export function LigneAAcheter({
  ligne,
  type,
  raison,
  prix,
  bande,
  choisie,
  onChoisir,
}: {
  ligne: ToBuyLineDto
  /** The type of the work: its `aspectKey` gives the shape of the cover. Unknown while loading. */
  type: EntityTypeDto | undefined
  /** Why the line is there: "sorti le 27 novembre", "et 16 autres ensuite". */
  raison: string
  /** What the next element costs, when an edition gives a price; an estimate. */
  prix: { montant: number; base: string | null } | null
  /** The volumes of the series, for the strip of spines; null when it is not a series. */
  bande: { possedes: number[]; total: number } | null
  choisie: boolean
  /** Absent for a guest. */
  onChoisir?: () => void
}) {
  const couverture = ligne.elements[0]?.coverImageUrl ?? ligne.coverImageUrl
  const titre = titreLigne(ligne)
  // Same height for every line; the width follows the shape of the type.
  const forme = `h-[68px] max-w-[120px] shrink-0 ${getEntityTypeVisual(type).aspectClassName}`
  return (
    <li className={`flex items-center gap-3 border-b border-ligneVerre py-3 last:border-b-0 sm:gap-4 ${choisie ? 'bg-accentTint/40' : ''}`}>
      {onChoisir && (
        <button
          type="button"
          role="checkbox"
          aria-checked={choisie}
          aria-label={`Choisir ${titre}`}
          onClick={onChoisir}
          className="-ml-2 flex size-11 shrink-0 items-center justify-center rounded-full"
        >
          <span
            aria-hidden="true"
            className={`flex size-6 items-center justify-center rounded-full transition ${
              choisie ? 'bg-accent text-accentInk' : 'ring-2 ring-textDim/50 ring-inset hover:ring-textPrimary'
            }`}
          >
            {choisie && <Check size={15} strokeWidth={3} />}
          </span>
        </button>
      )}
      <Link to={`/entity/${ligne.entityId}`} className="flex min-w-0 flex-1 items-center gap-3 rounded-xl sm:gap-4" aria-label={`${titre} : ouvrir la fiche`}>
        <Jaquette
          src={couverture}
          className={`${forme} object-cover`}
          repli={
            <span aria-hidden="true" className={`${forme} flex items-center justify-center bg-surface2 font-display text-lg font-bold text-textDim`}>
              {ligne.title.charAt(0).toUpperCase()}
            </span>
          }
        />
        <span className="flex min-w-0 flex-col gap-1">
          <span className="text-[15px] leading-tight font-bold text-textPrimary sm:text-base">{titre}</span>
          {bande && <BandeDeDos possedes={bande.possedes} total={bande.total} prochain={ligne.elements[0]?.number ?? null} />}
          <span className="text-[13px] leading-snug text-textDim">{raison}</span>
        </span>
      </Link>
      {prix && (
        <p className="shrink-0 text-right">
          <span className="font-display text-lg font-bold whitespace-nowrap text-textPrimary tabular-nums">≈ {formaterEuros(prix.montant)}</span>
          {prix.base && <span className="sr-only"> ({prix.base})</span>}
        </p>
      )}
    </li>
  )
}
