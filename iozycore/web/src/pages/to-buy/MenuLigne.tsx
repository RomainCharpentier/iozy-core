import { useEffect, useRef, useState } from 'react'
import { MoreHorizontal } from 'lucide-react'
import type { ToBuyLineDto } from '@/common/types/api'
import type { Arret } from './useArreterDeVouloir'

const CHOIX: Record<'suivi' | 'envie', { arret: Arret; titre: string; detail: string }[]> = {
  suivi: [
    { arret: 'PAUSED', titre: 'Mettre en pause', detail: 'Ses manques ne comptent plus' },
    { arret: 'DROPPED', titre: 'Ne plus suivre', detail: 'Tu gardes ce que tu as' },
  ],
  envie: [{ arret: 'WISH', titre: 'Retirer de mes envies', detail: 'Il quitte ta liste' }],
}

/**
 * The "…" of a line: ways to stop wanting it (see useArreterDeVouloir).
 * A menu button: Escape or a click beside it closes it, and the focus goes
 * back to the button.
 */
export function MenuLigne({
  ligne,
  onArreter,
  onEcarter,
}: {
  ligne: ToBuyLineDto
  onArreter: (arret: Arret) => void
  /** "Pas ce tome": absent when the line is the work itself, or a wish (removing it is the gesture). */
  onEcarter?: () => void
}) {
  const [ouvert, setOuvert] = useState(false)
  const bouton = useRef<HTMLButtonElement>(null)
  const menu = useRef<HTMLUListElement>(null)

  useEffect(() => {
    if (!ouvert) return
    menu.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus()
    const fermer = (event: Event) => {
      if (event instanceof KeyboardEvent && event.key !== 'Escape') return
      if (event instanceof MouseEvent && menu.current?.parentElement?.contains(event.target as Node)) return
      setOuvert(false)
      if (event instanceof KeyboardEvent) bouton.current?.focus()
    }
    document.addEventListener('keydown', fermer)
    document.addEventListener('mousedown', fermer)
    return () => {
      document.removeEventListener('keydown', fermer)
      document.removeEventListener('mousedown', fermer)
    }
  }, [ouvert])

  return (
    <div className="relative shrink-0">
      <button
        ref={bouton}
        type="button"
        aria-haspopup="menu"
        aria-expanded={ouvert}
        aria-label={`Autres choix pour ${ligne.title}`}
        onClick={() => setOuvert((o) => !o)}
        className="flex size-11 items-center justify-center rounded-full text-textDim hover:text-textPrimary"
      >
        <MoreHorizontal size={18} aria-hidden="true" />
      </button>
      {ouvert && (
        <ul ref={menu} role="menu" aria-label={`Autres choix pour ${ligne.title}`} className="absolute top-full right-0 z-30 flex w-64 flex-col rounded-2xl bg-surface p-1.5 shadow-token-elevated ring-1 ring-line">
          {onEcarter && (
            <li role="none">
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOuvert(false)
                  onEcarter()
                }}
                className="flex w-full flex-col rounded-xl px-3 py-2 text-left hover:bg-surface2 focus-visible:bg-surface2"
              >
                <span className="text-sm font-semibold text-textPrimary">Pas ce tome</span>
                <span className="text-[12.5px] text-textDim">Choisir ce que tu écartes</span>
              </button>
            </li>
          )}
          {CHOIX[ligne.kind === 'WISH' ? 'envie' : 'suivi'].map((choix) => (
            <li key={choix.arret} role="none">
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOuvert(false)
                  onArreter(choix.arret)
                }}
                className="flex w-full flex-col rounded-xl px-3 py-2 text-left hover:bg-surface2 focus-visible:bg-surface2"
              >
                <span className="text-sm font-semibold text-textPrimary">{choix.titre}</span>
                <span className="text-[12.5px] text-textDim">{choix.detail}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
