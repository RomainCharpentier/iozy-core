import { ChevronDown } from 'lucide-react'

/**
 * What was set aside with "Pas ce tome", folded at the bottom of its type:
 * never counted, and taken back in one tap.
 */
export function EcartesReplies({
  ecartes,
  enCours,
  onReprendre,
}: {
  ecartes: { entityId: string; elementKey: string; label: string; titre: string }[]
  enCours: boolean
  /** Absent for a guest. */
  onReprendre?: (ecarte: { entityId: string; elementKey: string }) => void
}) {
  if (ecartes.length === 0) return null
  return (
    <details className="group border-b border-ligneVerre">
      <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 py-3 [&::-webkit-details-marker]:hidden">
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="font-bold text-textPrimary">
            Écarté{ecartes.length > 1 ? 's' : ''} · {ecartes.length}
          </span>
          <span className="truncate text-secondaire text-textDim">{ecartes.map((e) => `${e.titre}, ${e.label}`).join(' · ')}</span>
        </span>
        <ChevronDown size={18} aria-hidden="true" className="shrink-0 text-textDim transition group-open:rotate-180" />
      </summary>
      <ul className="flex flex-col pb-2">
        {ecartes.map((e) => (
          <li key={`${e.entityId}:${e.elementKey}`} className="flex items-center gap-3 py-2">
            <span className="min-w-0 flex-1 truncate text-textPrimary">
              <span className="font-semibold">{e.titre}</span>, {e.label}
            </span>
            {onReprendre && (
              <button type="button" className="btn-secondaire shrink-0" disabled={enCours} onClick={() => onReprendre(e)} aria-label={`Je reprends ${e.titre}, ${e.label}`}>
                Je le reprends
              </button>
            )}
          </li>
        ))}
      </ul>
    </details>
  )
}
