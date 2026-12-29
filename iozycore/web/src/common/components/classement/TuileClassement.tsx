import { useState, type ComponentProps } from 'react'
import { Check } from 'lucide-react'
import { Jaquette } from '@/common/components/Jaquette'

/** A cover to choose on a board: one height for its row, given by the caller, and its own shape. */
export function TuileClassement({
  titre,
  jaquette,
  choisie,
  className = '',
  ...bouton
}: { titre: string; jaquette: string | null; choisie: boolean } & Omit<ComponentProps<'button'>, 'type' | 'style' | 'title'>) {
  const [shape, setShape] = useState(2 / 3)
  return (
    <button
      type="button"
      aria-pressed={choisie}
      title={titre}
      // A square box is not cut into a book.
      style={{ aspectRatio: shape }}
      className={`relative shrink-0 overflow-hidden rounded-[4px] transition-transform hover:-translate-y-1 focus-visible:-translate-y-1 ${
        choisie ? '-translate-y-1 ring-3 ring-vive' : ''
      } ${className}`}
      {...bouton}
    >
      <Jaquette src={jaquette} className="h-full w-full object-cover" onShape={setShape} repli={<RepliTitre titre={titre} />} />
      {choisie && (
        <span className="absolute inset-0 m-auto flex h-7 w-7 items-center justify-center rounded-full bg-vive text-encreVive">
          <Check size={16} aria-hidden="true" />
        </span>
      )}
    </button>
  )
}

/**
 * The title of a tile without a cover. The tile is 48 px wide on a phone: a
 * long title breaks inside words when it must, and ends with an ellipsis; the
 * full title stays in the name of the button.
 */
function RepliTitre({ titre }: { titre: string }) {
  return (
    <span className="flex h-full w-full items-center justify-center bg-surface2 px-0.5 text-center text-[10px] text-textDim">
      <span className="line-clamp-5 leading-tight [overflow-wrap:anywhere]">{titre}</span>
    </span>
  )
}
