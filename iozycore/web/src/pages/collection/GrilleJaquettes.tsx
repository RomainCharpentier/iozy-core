import { useQuery } from '@tanstack/react-query'
import { Heart } from 'lucide-react'
import { Link } from 'react-router-dom'
import { listAllExperiences } from '@/common/api/experiences'
import { Tuile } from '@/common/components/Tuile'
import { ratingsOf } from '@/common/lib/experiences'
import { queryKeys } from '@/common/lib/queryKeys'
import type { EntityTypeDto } from '@/common/types/api'
import type { ObjetSalle } from './SalleCollection'

/**
 * One category in large covers of one size (owner's mockup, 2026-12-29): all of
 * it, in the order received, with the volumes one has and one's rating. What is
 * only wished or followed comes after what is owned.
 */
export function GrilleJaquettes({
  entityType,
  objets,
  nommee,
  texte = '',
  onOuvrir,
}: {
  entityType: EntityTypeDto
  objets: ObjetSalle[]
  /** The page of a category already says its name. */
  nommee: boolean
  /** What is typed in the filter: the page of the category keeps it. */
  texte?: string
  onOuvrir: (entityId: string, jaquette: HTMLElement | null) => void
}) {
  const notes = ratingsOf(useQuery({ queryKey: queryKeys.allExperiences, queryFn: listAllExperiences }).data ?? [])
  const possedes = objets.filter((o) => o.possede).length
  const autres = objets.length - possedes
  const ordre = [...objets].sort((a, b) => Number(b.possede) - Number(a.possede))

  return (
    <section aria-label={entityType.label} className="mt-9 first:mt-0">
      {nommee && (
        <div className="mb-3 flex items-baseline gap-3">
          <h2 className="font-display text-2xl font-bold tracking-[-0.04em] lg:text-[1.625rem]">
            <Link to={`/collection/${entityType.id}${texte ? `?q=${encodeURIComponent(texte)}` : ''}`} className="inline-flex min-h-11 items-center hover:underline">
              {entityType.label}
            </Link>
          </h2>
          <span className="text-lg font-semibold text-textDim tabular-nums">{possedes || ''}</span>
          {autres > 0 && <span className="text-sm text-textDim">{autres} pas encore à toi</span>}
        </div>
      )}
      <ul data-rangee="" className="grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-[repeat(auto-fill,minmax(9.375rem,1fr))] lg:gap-x-5 lg:gap-y-6.5">
        {ordre.map(({ tuile, compte, possede, envie }) => {
          const note = notes.get(tuile.entityId)
          return (
            <li key={tuile.key} data-oeuvre={tuile.entityId} className="relative min-w-0">
              <button
                type="button"
                title={tuile.title}
                aria-label={[tuile.title, possede ? tuile.subtitle : compte, tuile.signal !== compte && tuile.signal, note !== undefined && `${note} sur 10`].filter(Boolean).join(', ')}
                onClick={(event) => onOuvrir(tuile.entityId, event.currentTarget.querySelector<HTMLElement>('[data-face]'))}
                className="group block w-full text-left"
              >
                <Tuile
                  estompe={envie}
                  objet={{
                    titre: tuile.title,
                    couverture: tuile.imageUrl,
                    sousTitre: (compte || note !== undefined) && (
                      <>
                        {compte}
                        {compte && note !== undefined && ' · '}
                        {note !== undefined && <span className="font-bold text-accentText">{note}</span>}
                      </>
                    ),
                  }}
                />
              </button>
              {envie && <Heart size={16} aria-hidden="true" className="pointer-events-none absolute top-2 right-2 fill-current drop-shadow" />}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
