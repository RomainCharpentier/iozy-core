import { Link, useSearchParams } from 'react-router-dom'
import type { EntityTypeDto } from '@/common/types/api'
import type { ObjetSalle } from './SalleCollection'

/** The name of a category over its works: how many are mine, how many are not yet. It chooses the category, and keeps what is filtered. */
export function TitreSalle({ entityType, objets }: { entityType: EntityTypeDto; objets: ObjetSalle[] }) {
  const [parametres] = useSearchParams()
  const suivants = new URLSearchParams(parametres)
  suivants.set('categorie', entityType.id)
  const possedes = objets.filter((o) => o.possede).length
  const autres = objets.length - possedes
  return (
    <div className="mb-3 flex items-baseline gap-3">
      <h2 className="font-display text-2xl font-bold tracking-[-0.04em] lg:text-[1.625rem]">
        {parametres.get('categorie') === entityType.id ? (
          <span className="inline-flex min-h-11 items-center">{entityType.label}</span>
        ) : (
          <Link to={`/collection?${suivants}`} className="inline-flex min-h-11 items-center hover:underline">
            {entityType.label}
          </Link>
        )}
      </h2>
      <span className="text-lg font-semibold text-textDim tabular-nums">{possedes || ''}</span>
      {autres > 0 && <span className="text-sm text-textDim">{autres} pas encore à toi</span>}
    </div>
  )
}
