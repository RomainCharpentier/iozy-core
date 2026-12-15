import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { listEntityTypes } from '@/common/api/entityTypes'
import { listWorks } from '@/common/api/works'
import { ErrorBanner } from '@/common/components/ErrorBanner'
import { Jaquette } from '@/common/components/Jaquette'
import { Squelette } from '@/common/components/Squelette'
import { queryKeys } from '@/common/lib/queryKeys'
import { coverImageUrlFrom } from '@/common/lib/coverImage'
import type { EntityResponse, WorkProgressDto } from '@/common/types/api'

type Ligne = Pick<
  WorkProgressDto,
  'entityId' | 'entityTypeId' | 'title' | 'coverImageUrl' | 'ownedCount' | 'totalCount' | 'missingCount'
>

/** What is closest to complete comes first, then what is complete; what is not started goes last. */
function ordre(a: Ligne, b: Ligne): number {
  const rang = (o: Ligne) => (o.ownedCount === 0 ? 3 : o.missingCount > 0 ? 0 : o.totalCount === null ? 1 : 2)
  return rang(a) - rang(b) || a.missingCount - b.missingCount || a.title.localeCompare(b.title, 'fr')
}

/**
 * The collection as lines: one work per line, a bar that fills with what is
 * owned, the count beside it. Everything followed fits on one screen. The bar
 * only says how many, never which ones: the entity page shows each element.
 * An unknown total draws no bar, since a proportion would be a guess.
 * `oeuvres`: the works the filters of the page keep. One only followed is in no
 * progress list: its line has no count.
 */
export function LignesCollection({ oeuvres }: { oeuvres: EntityResponse[] }) {
  const progression = useQuery({ queryKey: queryKeys.works.list, queryFn: listWorks })
  const types = useQuery({ queryKey: queryKeys.entityTypes.all, queryFn: listEntityTypes })
  if (progression.isPending) return <Squelette lignes={8} />
  if (progression.isError) return <ErrorBanner message={progression.error.message} />
  const nomDuType = new Map((types.data ?? []).map((t) => [t.id, t.label]))
  const parOeuvre = new Map(progression.data.map((o) => [o.entityId, o]))
  const lignes = oeuvres
    .map(
      (e): Ligne =>
        parOeuvre.get(e.id) ?? {
          entityId: e.id,
          entityTypeId: e.entityTypeId,
          title: e.title,
          coverImageUrl: coverImageUrlFrom(e.attributes),
          ownedCount: 0,
          totalCount: null,
          missingCount: 0,
        },
    )
    .sort(ordre)
  // Only what is started is "à trouver": a wish is not a hole.
  const aTrouver = lignes.reduce((somme, o) => somme + (o.ownedCount > 0 ? o.missingCount : 0), 0)

  return (
    <section aria-label="Ma collection, ligne par ligne">
      <p className="pb-3 text-sm text-textDim">
        {lignes.length} œuvre{lignes.length > 1 ? 's' : ''}
        {aTrouver > 0 && ` · ${aTrouver} à trouver`}
      </p>
      <ul>
        {lignes.map((oeuvre) => {
          const total = oeuvre.totalCount
          const part = total ? Math.min(100, (oeuvre.ownedCount / total) * 100) : 0
          return (
            <li key={oeuvre.entityId} className="border-t border-lineStrong">
              <Link
                to={`/entity/${oeuvre.entityId}`}
                className="grid min-h-[60px] grid-cols-[34px_minmax(0,1fr)_auto] items-center gap-x-4 py-1.5 hover:bg-rowHover sm:grid-cols-[34px_minmax(0,220px)_minmax(0,1fr)_auto]"
              >
                <Jaquette
                  src={oeuvre.coverImageUrl}
                  className="h-[50px] w-[34px] rounded-[2px] object-cover"
                  repli={<span className="block h-[50px] w-[34px] rounded-[2px] bg-surface2" />}
                />
                <span className="min-w-0">
                  <span className="block truncate font-display text-corps font-semibold text-textPrimary">{oeuvre.title}</span>
                  <span className="block text-xs text-textDim">{nomDuType.get(oeuvre.entityTypeId) ?? 'Catégorie'}</span>
                </span>
                <span aria-hidden="true" className="col-span-3 row-start-2 h-2 sm:col-span-1 sm:row-start-auto sm:h-[18px]">
                  {total !== null && (
                    <span className="block h-full rounded-[2px] shadow-[inset_0_0_0_1px_var(--color-muted)]">
                      <span className="block h-full rounded-[2px] bg-accent" style={{ width: `${part}%` }} />
                    </span>
                  )}
                </span>
                <span className="min-w-[72px] text-right font-display text-corps font-semibold whitespace-nowrap text-textPrimary">
                  {(total !== null || oeuvre.ownedCount > 0) && (
                    <>
                      {oeuvre.ownedCount}
                      <span className="font-medium text-textDim">{total !== null ? `/${total}` : ' · total inconnu'}</span>
                    </>
                  )}
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
