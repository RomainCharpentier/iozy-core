import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

/** One part of the home page under the scene: its title, where it leads, its covers. */
export function Bande({
  titre,
  detail,
  lien,
  action,
  children,
}: {
  titre: string
  detail?: ReactNode
  lien?: { vers: string; texte: string }
  action?: ReactNode
  children: ReactNode
}) {
  return (
    <section aria-label={titre} className="min-w-0">
      <div className="mb-3 flex min-h-11 items-center gap-3">
        <h2 className="font-display text-bloc font-bold tracking-[-0.03em] text-textPrimary">{titre}</h2>
        {detail && <span className="text-sm text-textDim max-sm:hidden">{detail}</span>}
        <span className="ml-auto flex items-center gap-4">
          {action}
          {lien && (
            <Link to={lien.vers} className="inline-flex min-h-11 items-center text-sm text-textDim hover:text-textPrimary">
              {lien.texte} →
            </Link>
          )}
        </span>
      </div>
      {children}
    </section>
  )
}
