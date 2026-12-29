import { useEffect, useRef, type ReactNode } from 'react'
import { SkipForward, X } from 'lucide-react'
import { ErrorBanner } from '@/common/components/ErrorBanner'

export const BOUTON_BARRE =
  'flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-textDim hover:bg-rowHover hover:text-textPrimary'

/**
 * The choices for the chosen cover (A-26, "Choisir, puis agir"): fixed at the
 * bottom, the board stays in sight and in reach. The frame of the ranks
 * (BarreRangs) and of the ratings. Escape closes.
 */
export function BarreChoix({
  libelle,
  titre,
  progress = null,
  error = null,
  enCours,
  onTouche,
  onSkip,
  onClose,
  actions,
  children,
}: {
  libelle: string
  titre: ReactNode
  /** In a row only: position in the queue (1-indexed). */
  progress?: { current: number; total: number } | null
  error?: string | null
  /** A choice is being saved: a second press would skip a work of the queue. */
  enCours: boolean
  onTouche: (touche: string) => void
  /** In a row only: next work, this one stays as it is. */
  onSkip?: () => void
  onClose: () => void
  actions?: ReactNode
  children: ReactNode
}) {
  const barre = useRef<HTMLDivElement>(null)

  // The board comes before the bar in the page: without this, the keyboard would cross every cover to reach the choices.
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
      // Not modal: a field of the page, or the palette, may be taking these keys.
      if (event.target instanceof HTMLElement && event.target.closest('input, textarea, [role="dialog"]')) return
      if (event.key === 'Escape') return onClose()
      if (!enCours) onTouche(event.key)
    }
    window.addEventListener('keydown', surTouche)
    return () => window.removeEventListener('keydown', surTouche)
  }, [enCours, onTouche, onClose])

  return (
    <div
      ref={barre}
      data-barre-choix=""
      role="region"
      aria-label={libelle}
      tabIndex={-1}
      className="barre-verre fixed inset-x-3 bottom-24 z-40 mx-auto flex w-fit max-w-full flex-col gap-2 rounded-[30px] p-2 shadow-token-sm ring-1 ring-ligneVerre outline-none lg:bottom-8"
    >
      {error && (
        <div role="alert">
          <ErrorBanner message={error} />
        </div>
      )}
      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 lg:flex-nowrap">
        <p className="min-w-0 flex-1 truncate pl-3 text-sm font-bold text-textPrimary lg:max-w-96" aria-live="polite">
          {progress && (
            <span className="font-medium text-textDim tabular-nums">
              {progress.current} / {progress.total} ·{' '}
            </span>
          )}
          {titre}
        </p>
        {children}
        <div className="flex">
          {actions}
          {onSkip && (
            <button type="button" onClick={onSkip} disabled={enCours} aria-label="Passer cette œuvre" title="Passer cette œuvre" className={BOUTON_BARRE}>
              <SkipForward size={18} />
            </button>
          )}
          <button type="button" onClick={onClose} aria-label="Fermer" className={BOUTON_BARRE}>
            <X size={18} />
          </button>
        </div>
      </div>
    </div>
  )
}
