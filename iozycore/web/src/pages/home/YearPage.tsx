import type { CSSProperties } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useMutation, useQuery } from '@tanstack/react-query'
import { ChevronLeft, ChevronRight, Star } from 'lucide-react'
import { listEntityTypes } from '@/common/api/entityTypes'
import { getYearlyRecap } from '@/common/api/insights'
import { ErrorBanner } from '@/common/components/ErrorBanner'
import { LienRetour } from '@/common/components/LienRetour'
import { Squelette } from '@/common/components/Squelette'
import { useNow } from '@/common/hooks/useNow'
import { queryKeys } from '@/common/lib/queryKeys'
import { useToast } from '@/common/lib/toast'
import type { YearFavoriteDto, YearWorkDto } from '@/common/types/api'
import { Couverture } from '@/common/components/Tuile'
import { aspectDe, ratioOf, rowsOf, type AspectDe } from './formes'
import { yearFigures, yearImage } from './yearImage'

/** One year of the collection (lot 375): its figures and what one preferred, beside the wall of all that came in. */
export function YearPage() {
  const thisYear = useNow().getFullYear()
  const year = Number(useParams().year) || thisYear
  const toast = useToast()
  const query = useQuery({ queryKey: queryKeys.insights.yearlyRecap(year), queryFn: () => getYearlyRecap(year), staleTime: 0 })
  const types = useQuery({ queryKey: queryKeys.entityTypes.all, queryFn: listEntityTypes })
  const aspect = aspectDe(types.data ?? [])
  const recap = query.data
  const years = [...(recap?.availableYears ?? []), thisYear]
  const save = useMutation({
    mutationFn: async () => {
      if (!recap) return
      const address = URL.createObjectURL(await yearImage(recap, (work) => ratioOf(aspect(work.entityTypeId))))
      const link = document.createElement('a')
      link.href = address
      link.download = `iozycore-${year}.jpg`
      link.click()
      setTimeout(() => URL.revokeObjectURL(address), 60_000)
    },
    onError: (error) => toast(`L’image n’a pas pu être faite : ${error.message}`),
  })

  return (
    <div className="flex flex-col gap-5">
      <LienRetour parDefaut={{ to: '/', libelle: 'Accueil' }} />
      <div className="grid gap-10 xl:grid-cols-[26rem_minmax(0,1fr)] xl:gap-14">
        <div className="flex min-w-0 flex-col gap-8">
          <h1 className="font-display text-[clamp(7rem,38vw,11rem)] leading-[0.8] font-bold tracking-[-0.06em] text-textPrimary">{year}</h1>
          <div className="flex flex-wrap items-center gap-2.5">
            <OtherYear year={Math.max(...years.filter((y) => y < year))} before />
            <OtherYear year={Math.min(...years.filter((y) => y > year))} />
            {!!recap?.works.length && (
              <button type="button" onClick={() => save.mutate()} disabled={save.isPending || types.isPending} className="btn-primaire">
                {save.isPending ? 'Image en cours…' : 'Enregistrer l’image'}
              </button>
            )}
          </div>
          {query.isError && <ErrorBanner message={`Cette année n’a pas pu être chargée : ${query.error.message}`} />}
          {query.isPending && <Squelette lignes={6} />}
          {recap && (
            <dl className="grid grid-cols-2 gap-6">
              {yearFigures(recap).map(([figure, word], i) => (
                <div key={word} className="flex flex-col-reverse justify-end">
                  <dt className="text-corps mt-1 text-textDim">
                    {word}
                    {i === 0 && recap.acquisitionsByType.length > 1 && (
                      <span className="block text-sm">{recap.acquisitionsByType.map((t) => `${t.entityTypeLabel} ${t.count}`).join(' · ')}</span>
                    )}
                  </dt>
                  <dd className="font-display text-6xl leading-none font-bold tracking-[-0.04em] text-textPrimary">{figure}</dd>
                </div>
              ))}
            </dl>
          )}
          {!!recap?.favorites.length && <Favorites works={recap.favorites} aspect={aspect} />}
        </div>
        {!!recap?.works.length && <Wall works={recap.works} aspect={aspect} />}
      </div>
    </div>
  )
}

/** The way to the year before or after; nothing when there is none (the bounds are then infinite). */
function OtherYear({ year, before = false }: { year: number; before?: boolean }) {
  if (!Number.isFinite(year)) return null
  return (
    <Link to={`/year/${year}`} className="btn-secondaire">
      {before && <ChevronLeft size={18} aria-hidden="true" />}
      {year}
      {!before && <ChevronRight size={18} aria-hidden="true" />}
    </Link>
  )
}

function Favorites({ works, aspect }: { works: YearFavoriteDto[]; aspect: AspectDe }) {
  return (
    <section aria-label="Ce que tu as préféré">
      <h2 className="font-display text-bloc font-bold tracking-[-0.03em] text-textPrimary">Ce que tu as préféré</h2>
      <ul className="mt-3 flex flex-col gap-3">
        {works.map((work) => (
          <li key={work.entityId}>
            <Link to={`/entity/${work.entityId}`} className="flex items-start gap-4">
              <Couverture objet={{ titre: work.title, couverture: work.coverImageUrl }} aspect={aspect(work.entityTypeId)} className="w-16 shrink-0" />
              <span className="min-w-0 pt-1">
                <span className="block font-display text-lg leading-tight font-bold text-textPrimary">{work.title}</span>{' '}
                <span className="mt-1 inline-flex items-center gap-1 font-bold text-warning">
                  <Star size={15} fill="currentColor" aria-hidden="true" />
                  {work.rating} <span className="sr-only">sur 10</span>
                </span>{' '}
                {work.comment && <span className="mt-0.5 line-clamp-3 text-sm text-textDim">{work.comment}</span>}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Every work that came in, the most gathered first. Each row fills the width; on a phone it wraps. */
function Wall({ works, aspect }: { works: YearWorkDto[]; aspect: AspectDe }) {
  const ratio = (work: YearWorkDto) => ratioOf(aspect(work.entityTypeId))
  return (
    <section aria-label="Arrivés dans l’année" className="flex min-w-0 flex-wrap content-start gap-3 md:flex-col md:flex-nowrap">
      {rowsOf(works, ratio, 1, 0.24).map((row) => (
        <ul key={row[0].entityId} className="contents md:flex md:gap-3">
          {row.map((work) => (
            <li
              key={work.entityId}
              style={{ '--r': ratio(work) } as CSSProperties}
              className="max-w-[calc(var(--r)*13rem)] min-w-0 grow-(--r) basis-[calc(var(--r)*8rem)] md:max-w-[calc(var(--r)*24rem)] md:basis-0"
            >
              <Link
                to={`/entity/${work.entityId}`}
                title={work.title}
                aria-label={work.count > 1 ? `${work.title}, ${work.count} objets` : work.title}
                className="relative block"
              >
                <Couverture objet={{ titre: work.title, couverture: work.coverImageUrl }} aspect={aspect(work.entityTypeId)} className="w-full" />
                {work.count > 1 && (
                  <span className="absolute right-1.5 bottom-1.5 rounded-full bg-textPrimary px-2 font-display text-sm font-bold text-background">{work.count}</span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      ))}
    </section>
  )
}
