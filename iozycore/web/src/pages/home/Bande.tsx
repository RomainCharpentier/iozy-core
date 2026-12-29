import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ChevronDown } from 'lucide-react'
import { ErrorBoundary } from '@/common/components/ErrorBoundary'
import { usePli } from './usePli'

/** One part of the home page: its title, which folds it, where it leads, and its covers. */
export function Bande({
  titre,
  entete,
  detail,
  lien,
  pli,
  children,
}: {
  titre: string
  /** The title drawn with more than words: a cover, a rating in colour. */
  entete?: ReactNode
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
        <h2 className="font-display text-2xl font-bold tracking-[-0.04em] lg:text-[1.625rem] text-textPrimary">
          <button type="button" aria-expanded={!plie} onClick={basculer} className="group flex min-h-11 items-center gap-2 text-left">
            {entete ?? titre}
            <ChevronDown size={20} aria-hidden="true" className={`shrink-0 text-textDim transition motion-reduce:transition-none ${plie ? '-rotate-90' : 'opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100'}`} />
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
