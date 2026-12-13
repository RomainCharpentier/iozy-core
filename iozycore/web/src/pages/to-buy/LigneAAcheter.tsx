import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Check } from 'lucide-react'
import { Jaquette } from '@/common/components/Jaquette'
import { getEntityTypeVisual } from '@/common/lib/entityTypeVisuals'
import { formaterEuros } from '@/common/lib/formats'
import { titreLigne } from '@/common/lib/libellesAchat'
import type { EntityTypeDto, ToBuyElementDto, ToBuyLineDto } from '@/common/types/api'
import { BandeDeDos } from './BandeDeDos'
import { MenuLigne } from './MenuLigne'
import type { Arret } from './useArreterDeVouloir'

/** Past this, the other elements wait behind "+N": a gap of 70 volumes is not 70 chips. */
const PUCES_MAX = 8

/**
 * One line of "Mes manques" (maquette `mes-manques-v5.html`). Its shape comes
 * from the work, not from the type:
 * <ul>
 *   <li><b>a series</b> (several elements, or a strip of volumes): its title,
 *       where it stands, and one chip per missing element - a chip chooses
 *       that element alone;</li>
 *   <li><b>one object</b> (a game, a wish): its title and why it is there.</li>
 * </ul>
 * The round chooses the next element, or empties the line's choice. The
 * gesture is in the bar at the bottom (A-22). The "…" stops wanting the
 * line. A guest, who cannot write, has no round, no chip to press, no menu.
 */
export function LigneAAcheter({
  ligne,
  type,
  raison,
  prix,
  bande,
  choisis,
  onChoisir,
  onChoisirElement,
  onArreter,
  onEcarter,
}: {
  ligne: ToBuyLineDto
  /** The type of the work: its `aspectKey` gives the shape of the cover. Unknown while loading. */
  type: EntityTypeDto | undefined
  /** Why the line is there: "sorti le 27 novembre", "Jeux de société". */
  raison: string
  /** What the elements of the line cost, when an edition gives a price; an estimate. */
  prix: { montant: number; base: string | null } | null
  /** The volumes of the series, for the strip of spines; null when it is not a series. */
  bande: { possedes: number[]; total: number } | null
  /** The keys of the elements of this line that are chosen. */
  choisis: Set<string>
  /** Absent for a guest. */
  onChoisir?: () => void
  onChoisirElement?: (element: ToBuyElementDto) => void
  /** The "…" menu: stop wanting the line. Absent for a guest. */
  onArreter?: (arret: Arret) => void
  onEcarter?: () => void
}) {
  const [toutVoir, setToutVoir] = useState(false)
  const serie = bande !== null || ligne.elements.length > 1
  // The next volume shows its own cover; an expansion does not stand for its game: the box does.
  const prochain = ligne.elements[0]
  const couverture = (prochain?.number != null ? prochain.coverImageUrl : null) ?? ligne.coverImageUrl ?? prochain?.coverImageUrl ?? null
  const titre = titreLigne(ligne)
  const choisie = choisis.size > 0
  const forme = `h-[60px] max-w-[110px] shrink-0 ${getEntityTypeVisual(type).aspectClassName}`
  const visibles = toutVoir ? ligne.elements : ligne.elements.slice(0, PUCES_MAX)
  const caches = ligne.elements.length - visibles.length
  return (
    // Two rows: the chips go under the title, across the price, the menu and the round. On one row they had
    // about 130 px in a column, one chip per line for an expansion ("Cities Anniversary Pack").
    <li
      className={`grid grid-cols-[auto_minmax(0,1fr)_auto_auto_auto] items-center gap-x-3 gap-y-2 border-b border-ligneVerre py-3 last:border-b-0 sm:gap-x-4 ${choisie ? 'bg-accentTint/40' : ''}`}
    >
      <Link
        to={`/entity/${ligne.entityId}`}
        className={`flex shrink-0 justify-center self-start rounded-md pointer-coarse:min-w-11 ${serie ? 'row-span-2' : ''}`}
        aria-label={`${ligne.title} : ouvrir la fiche`}
      >
        <Jaquette
          src={couverture}
          className={`${forme} object-cover`}
          repli={
            <span aria-hidden="true" className={`${forme} flex items-center justify-center bg-surface2 font-display text-lg font-bold text-textDim`}>
              {ligne.title.charAt(0).toUpperCase()}
            </span>
          }
        />
      </Link>
      <div className="flex min-w-0 flex-col gap-1">
        <p className="flex flex-wrap items-baseline gap-x-2 text-corps leading-tight font-bold text-textPrimary sm:text-base">
          {serie ? ligne.title : titre}
          {serie && bande && (
            <span className="text-mention font-medium whitespace-nowrap text-textDim">
              {bande.possedes.length} sur {bande.total}
            </span>
          )}
        </p>
        {bande && <BandeDeDos possedes={bande.possedes} total={bande.total} prochain={ligne.elements[0]?.number ?? null} />}
        {!serie && <span className="text-secondaire leading-snug text-textDim">{raison}</span>}
      </div>
      <p className="shrink-0 text-right">
        {prix ? (
          <>
            <span className="font-display text-lg font-bold whitespace-nowrap text-textPrimary tabular-nums">≈ {formaterEuros(prix.montant)}</span>
            {prix.base && <span className="sr-only"> ({prix.base})</span>}
          </>
        ) : (
          <span className="text-secondaire text-textDim">prix ?</span>
        )}
      </p>
      {onArreter && (
        <MenuLigne
          ligne={ligne}
          onArreter={onArreter}
          onEcarter={onEcarter && ligne.kind !== 'WISH' && ligne.elements.some((e) => e.key !== 'work') ? onEcarter : undefined}
        />
      )}
      {onChoisir && (
        <button
          type="button"
          role="checkbox"
          aria-checked={choisie}
          aria-label={`Choisir ${titre}`}
          onClick={onChoisir}
          className="-mr-2 flex size-11 shrink-0 items-center justify-center rounded-full"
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
      {serie && (
        <ul aria-label={`Ce qui manque de ${ligne.title}`} className="col-span-4 col-start-2 flex flex-wrap gap-1.5">
          {visibles.map((element) => (
            <li key={element.key}>
              <Puce element={element} titre={ligne.title} choisie={choisis.has(element.key)} onChoisir={onChoisirElement} />
            </li>
          ))}
          {caches > 0 && (
            <li>
              <button type="button" className="min-h-8 rounded-full px-2 text-mention font-semibold text-textDim hover:text-textPrimary pointer-coarse:min-h-11 pointer-coarse:min-w-11" onClick={() => setToutVoir(true)}>
                +{caches}
              </button>
            </li>
          )}
        </ul>
      )}
    </li>
  )
}

/** "T. 12" for a volume, the catalog label otherwise ("Asie", "Arkham City"). */
function libellePuce(element: ToBuyElementDto): string {
  return element.label.replace(/^Tome (\d+)$/, 'T. $1')
}

function Puce({
  element,
  titre,
  choisie,
  onChoisir,
}: {
  element: ToBuyElementDto
  titre: string
  choisie: boolean
  onChoisir?: (element: ToBuyElementDto) => void
}) {
  // 32 px under a mouse keeps a long series compact; 44 px under a finger (lot 291).
  const classe = `inline-flex min-h-8 items-center justify-center rounded-full px-2.5 text-mention whitespace-nowrap font-semibold tabular-nums pointer-coarse:min-h-11 pointer-coarse:min-w-11 ${
    choisie ? 'bg-accent text-accentInk' : 'bg-surface2 text-textPrimary'
  }`
  if (!onChoisir) return <span className={classe}>{libellePuce(element)}</span>
  return (
    <button type="button" aria-pressed={choisie} aria-label={`${element.label}, ${titre}`} className={`${classe} transition hover:ring-1 hover:ring-textDim`} onClick={() => onChoisir(element)}>
      {libellePuce(element)}
    </button>
  )
}
