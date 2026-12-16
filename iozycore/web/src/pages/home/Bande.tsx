import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ChevronDown } from 'lucide-react'
import { ErrorBoundary } from '@/common/components/ErrorBoundary'
import { usePli } from './usePli'

/** One part of the home page: its title, which folds it, where it leads, and its covers. */
export function Bande({
  titre,
  detail,
  lien,
  pli,
  children,
}: {
  titre: string
  detail?: ReactNode
  lien?: { vers: string; texte: string }
  /** When something around the part depends on it too. */
  pli?: ReturnType<typeof usePli>
  children: ReactNode
}) {
  const own = usePli(titre)
  const [plie, basculer] = pli ?? own
  return (
    <section aria-label={titre} className="min-w-0">
      <div className="flex min-h-11 items-center gap-3">
        <h2 className="font-display text-bloc font-bold tracking-[-0.03em] text-textPrimary">
          <button type="button" aria-expanded={!plie} onClick={basculer} className="flex min-h-11 items-center gap-2 text-left">
            {titre}
            <ChevronDown size={20} aria-hidden="true" className={`shrink-0 text-textDim transition-transform motion-reduce:transition-none ${plie ? '-rotate-90' : ''}`} />
          </button>
        </h2>
        {detail && <span className={`text-sm text-textDim ${lien ? 'max-sm:hidden' : ''}`}>{detail}</span>}
        {lien && (
          <Link to={lien.vers} className="ml-auto inline-flex min-h-11 shrink-0 items-center text-sm text-textDim hover:text-textPrimary">
            {lien.texte} →
          </Link>
        )}
      </div>
      {!plie && (
        <div className="mt-3">
          <ErrorBoundary part={titre}>{children}</ErrorBoundary>
        </div>
      )}
    </section>
  )
}
