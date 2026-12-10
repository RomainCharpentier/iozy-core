import { useState, type ReactNode } from 'react'

export interface ActionArc {
  /** What the button does, read aloud and shown on hover. */
  libelle: string
  icone: ReactNode
  onClick: () => void
  /** Destroys something: the first click arms it (red), the second acts. */
  confirmer?: string
  /** The state is on (a wanted volume): the button is filled. */
  actif?: boolean
  desactive?: boolean
}

/** Up and over the tile: left, top, right; two icons sit either side of the top. */
const ANGLES = [-150, -90, -30]
const ANGLES_A_DEUX = [-125, -55]
const RAYON = 58

/**
 * The arc of actions of a volume (owner, 2026-12-10): a click on the tile
 * fans out up to three round icons above it. Escape, a click elsewhere or on
 * the tile again folds it (handled by the grid).
 */
export function ArcActions({ actions }: { actions: ActionArc[] }) {
  const [armee, setArmee] = useState<string | null>(null)
  return (
    <div role="group" aria-label="Actions du tome" className="absolute top-[38%] left-1/2 z-30">
      {actions.slice(0, 3).map((action, index) => {
        const angle = ((actions.length === 1 ? -90 : actions.length === 2 ? ANGLES_A_DEUX[index] : ANGLES[index]) * Math.PI) / 180
        const armeeIci = armee === action.libelle
        const fond = armeeIci
          ? 'bg-danger text-dangerInk'
          : action.actif
            ? 'bg-accent text-accentInk'
            : 'bg-surface text-textPrimary hover:bg-accent hover:text-accentInk'
        const nom = armeeIci && action.confirmer ? action.confirmer : action.libelle
        return (
          <button
            key={action.libelle}
            type="button"
            autoFocus={index === 0}
            aria-label={nom}
            title={nom}
            disabled={action.desactive}
            onClick={() => {
              if (action.confirmer && !armeeIci) {
                setArmee(action.libelle)
                return
              }
              action.onClick()
            }}
            className={`iozy-arc-bouton flex items-center justify-center rounded-full shadow-token-elevated ring-1 ring-line disabled:opacity-60 ${fond}`}
            style={
              {
                '--x': `${Math.round(Math.cos(angle) * RAYON)}px`,
                '--y': `${Math.round(Math.sin(angle) * RAYON)}px`,
                '--delai': `${index * 40}ms`,
              } as React.CSSProperties
            }
          >
            {action.icone}
          </button>
        )
      })}
    </div>
  )
}
