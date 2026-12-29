import { useEffect, useRef, useState } from 'react'
import { ExternalLink, MoreHorizontal } from 'lucide-react'
import type { ToBuyLineDto } from '@/common/types/api'
import { libelleEcarter } from '@/common/lib/libellesAchat'
import type { Arret } from './useArreterDeVouloir'

const CHOIX: Record<'suivi' | 'envie', { arret: Arret; titre: string }[]> = {
  suivi: [
    { arret: 'PAUSED', titre: 'Mettre en pause' },
    { arret: 'DROPPED', titre: 'Ne plus suivre' },
  ],
  envie: [{ arret: 'WISH', titre: 'Retirer de mes envies' }],
}

const MENU_WIDTH = 256

/** Second-hand sites, searched by a plain link: the app reads none of them (D-03). */
const OCCASION = [
  { site: 'Vinted', adresse: (texte: string) => `https://www.vinted.fr/catalog?search_text=${encodeURIComponent(texte)}` },
  { site: 'Leboncoin', adresse: (texte: string) => `https://www.leboncoin.fr/recherche?text=${encodeURIComponent(texte)}` },
]

/** What a seller would write: the title, then the next element ("Berserk tome 12", "Catan Marins"). */
function texteDeRecherche(ligne: ToBuyLineDto): string {
  const prochain = ligne.elements[0]
  if (!prochain || prochain.key === 'work') return ligne.title
  return `${ligne.title} ${prochain.label.replace(/^Tome/, 'tome')}`
}

/**
 * The "…" of a line: ways to stop wanting it (see useArreterDeVouloir), and
 * a search on a second-hand site, ready-filled, for what is out.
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
  // Under the button, moved sideways as much as the screen asks: a card can be on either edge.
  const [left, setLeft] = useState(0)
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
        onClick={(event) => {
          const { left: x, right } = event.currentTarget.getBoundingClientRect()
          setLeft(Math.max(8, Math.min(right, window.innerWidth - 8) - MENU_WIDTH) - x)
          setOuvert((o) => !o)
        }}
        className="flex size-11 items-center justify-center rounded-full text-textDim hover:text-textPrimary"
      >
        <MoreHorizontal size={18} aria-hidden="true" />
      </button>
      {ouvert && (
        <ul ref={menu} role="menu" aria-label={`Autres choix pour ${ligne.title}`} style={{ left, width: MENU_WIDTH }} className="absolute top-full z-30 flex flex-col rounded-2xl bg-surface p-1.5 shadow-token-elevated ring-1 ring-line">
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
                <span className="text-sm font-semibold text-textPrimary">{libelleEcarter(ligne)}</span>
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
              </button>
            </li>
          ))}
          {ligne.kind !== 'UPCOMING' &&
            OCCASION.map(({ site, adresse }) => (
              <li key={site} role="none">
                <a
                  role="menuitem"
                  href={adresse(texteDeRecherche(ligne))}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setOuvert(false)}
                  className="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left hover:bg-surface2 focus-visible:bg-surface2"
                >
                  <span className="text-sm font-semibold text-textPrimary">Chercher sur {site}</span>
                  <ExternalLink size={14} aria-hidden="true" className="shrink-0 text-textDim" />
                </a>
              </li>
            ))}
        </ul>
      )}
    </div>
  )
}
