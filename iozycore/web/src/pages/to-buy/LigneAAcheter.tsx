import { useId, useState } from 'react'
import { Link } from 'react-router-dom'
import { Jaquette } from '@/common/components/Jaquette'
import { getEntityTypeVisual } from '@/common/lib/entityTypeVisuals'
import type { EntityTypeDto, ToBuyLineDto } from '@/common/types/api'
import { apresLeProchain, nomJeLAi, sousTitreLigne, suiteElements, titreLigne } from '@/common/lib/libellesAchat'

/**
 * One thing to buy: its cover, what it is, why it is there, and "Je l'ai".
 * No state label under it: the line itself is what is missing, and its
 * outline in the vivid tone says so (lot 210).
 *
 * <p>A series one continues shows its next volume only (A-19); "et 2 autres"
 * unfolds the rest, under the line, without leaving the page.
 */
export function LigneAAcheter({
  ligne,
  type,
  cout = null,
  onJeLAi,
}: {
  ligne: ToBuyLineDto
  /** The type of the work: its `aspectKey` gives the shape of the cover. Unknown while loading. */
  type: EntityTypeDto | undefined
  /** What the next volume costs, with its basis ("~9,00 € (théorique)"); null when unknown. */
  cout?: string | null
  onJeLAi: () => void
}) {
  const couverture = ligne.elements[0]?.coverImageUrl ?? ligne.coverImageUrl
  const titre = titreLigne(ligne)
  const autres = apresLeProchain(ligne)
  const [deplie, setDeplie] = useState(false)
  const idAutres = useId()
  // Same height for every line; the width follows the shape of the type
  // (a book is tall, a board game box is square).
  const forme = `h-[74px] max-w-[132px] shrink-0 ${getEntityTypeVisual(type).aspectClassName}`
  return (
    <li className="border-b border-ligneVerre py-2.5 last:border-b-0">
      <div className="flex items-center gap-3 sm:gap-4">
        <Link
          to={`/entity/${ligne.entityId}`}
          className="flex min-w-0 flex-1 items-center gap-3 rounded-xl sm:gap-4"
          aria-label={`${titre} : ouvrir la fiche`}
        >
          <Jaquette
            src={couverture}
            className={`${forme} object-cover`}
            repli={
              <span
                aria-hidden="true"
                className={`${forme} flex items-center justify-center bg-surface2 font-display text-lg font-bold text-textDim`}
              >
                {ligne.title.charAt(0).toUpperCase()}
              </span>
            }
          />
          <span className="flex min-w-0 flex-col gap-0.5">
            <span className="truncate text-[15px] font-bold text-textPrimary sm:text-base">{titre}</span>
            <span className="truncate text-[13px] text-textDim">
              {sousTitreLigne(ligne)}
              {cout && ` · ${cout}`}
            </span>
          </span>
        </Link>
        <button
          type="button"
          onClick={onJeLAi}
          aria-label={nomJeLAi(ligne)}
          className="iozy-teinte inline-flex min-h-11 shrink-0 items-center rounded-full border border-vive px-4 text-sm font-bold text-accentText transition hover:bg-accentTint active:scale-[0.98]"
        >
          Je l’ai
        </button>
      </div>
      {autres.length > 0 && (
        <div className="mt-1 flex flex-col items-start gap-1 pl-[calc(49px+0.75rem)] sm:pl-[calc(49px+1rem)]">
          <button
            type="button"
            aria-expanded={deplie}
            aria-controls={idAutres}
            onClick={() => setDeplie((d) => !d)}
            className="min-h-8 text-[13px] font-semibold text-textDim underline decoration-dotted underline-offset-4 hover:text-textPrimary"
          >
            {deplie ? 'Replier' : `et ${autres.length} ${autres.length > 1 ? 'autres' : 'autre'}`}
          </button>
          {deplie && (
            <p id={idAutres} className="text-[13px] text-textDim">
              Ensuite : {suiteElements(autres)}.
            </p>
          )}
        </div>
      )}
    </li>
  )
}
