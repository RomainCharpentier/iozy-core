import { useEffect } from 'react'
import { PackageCheck } from 'lucide-react'
import { formaterEuros } from '@/common/lib/formats'

/**
 * The one place where the chosen lines are acted upon (A-22, "Choisir, puis
 * agir"): fixed at the bottom, above the navigation on a phone. It says how
 * many are chosen and what they cost when known, and holds the gesture.
 * Escape empties the choice.
 */
export function BarreChoix({
  nombre,
  total,
  enCours,
  onJeLesAi,
  onVider,
}: {
  nombre: number
  /** The sum of the known prices; null when none is known. */
  total: number | null
  enCours: boolean
  onJeLesAi: () => void
  onVider: () => void
}) {
  useEffect(() => {
    const surEchap = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onVider()
    }
    window.addEventListener('keydown', surEchap)
    return () => window.removeEventListener('keydown', surEchap)
  }, [onVider])

  return (
    <div
      role="region"
      aria-label="Ce que tu as choisi"
      className="fixed inset-x-3 bottom-24 z-40 mx-auto flex max-w-xl items-center gap-3 rounded-full barre-verre py-2 pr-2 pl-5 shadow-token-sm ring-1 ring-ligneVerre lg:bottom-8"
    >
      <p className="min-w-0 flex-1 text-sm text-textPrimary" aria-live="polite">
        <span className="font-bold">
          {nombre} choisi{nombre > 1 ? 's' : ''}
        </span>
        {total !== null && <span className="text-textDim"> · ≈ {formaterEuros(total)}</span>}
      </p>
      <button type="button" className="btn-discret shrink-0" onClick={onVider}>
        Tout enlever
      </button>
      <button type="button" className="btn-primaire shrink-0" onClick={onJeLesAi} disabled={enCours}>
        <PackageCheck size={18} aria-hidden="true" />
        {nombre > 1 ? 'Je les ai' : 'Je l’ai'}
      </button>
    </div>
  )
}
