import { Link, useParams } from 'react-router-dom'
import { useMutation, useQuery } from '@tanstack/react-query'
import { ChevronLeft, ChevronRight, Download } from 'lucide-react'
import { listEntityTypes } from '@/common/api/entityTypes'
import { getYearlyRecap } from '@/common/api/insights'
import { listAllOwnerships } from '@/common/api/ownerships'
import { ErrorBanner } from '@/common/components/ErrorBanner'
import { LienRetour } from '@/common/components/LienRetour'
import { Squelette } from '@/common/components/Squelette'
import { usePleinCadre } from '@/common/components/pleinCadre/usePleinCadre'
import { useNow } from '@/common/hooks/useNow'
import { PILL, PILL_VIVID } from '@/common/lib/pill'
import { queryKeys } from '@/common/lib/queryKeys'
import { useToast } from '@/common/lib/toast'
import type { YearFavoriteDto } from '@/common/types/api'
import { Couverture } from '@/common/components/Tuile'
import { aspectDe, ratioOf, type AspectDe } from './formes'
import { yearFigures, yearImage } from './yearImage'
import { monthsOf, type YearMonth } from './yearMonths'

const HEADING = 'font-display text-[1.375rem] font-bold tracking-[-0.03em] text-textPrimary sm:text-[1.625rem]'
/** One height, the width of its own shape. */
const COVER = 'h-30 max-w-full rounded-[7px] shadow-token-elevated sm:h-42'

/** One year of the collection (lot 515): its figures, what one preferred, and what came in month by month. */
export function YearPage() {
  const thisYear = useNow().getFullYear()
  const year = Number(useParams().year) || thisYear
  const toast = useToast()
  const query = useQuery({ queryKey: queryKeys.insights.yearlyRecap(year), queryFn: () => getYearlyRecap(year), staleTime: 0 })
  const types = useQuery({ queryKey: queryKeys.entityTypes.all, queryFn: listEntityTypes })
  const ownerships = useQuery({ queryKey: queryKeys.allOwnerships, queryFn: listAllOwnerships })
  const aspect = aspectDe(types.data ?? [])
  const recap = query.data
  usePleinCadre([...(recap?.favorites ?? []), ...(recap?.works ?? [])].find((work) => work.coverImageUrl)?.coverImageUrl)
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

  const months = recap && ownerships.data && monthsOf(recap, ownerships.data)

  return (
    <div className="flex flex-col gap-8">
      <div className="flex items-center justify-between gap-2.5">
        <LienRetour pill parDefaut={{ to: '/', libelle: 'Accueil' }} />
        <div className="flex items-center gap-2 sm:gap-2.5">
          <OtherYear year={Math.max(...years.filter((y) => y < year))} before />
          <OtherYear year={Math.min(...years.filter((y) => y > year))} />
          {!!recap?.works.length && (
            <button type="button" aria-label="Enregistrer l’image" title="Enregistrer l’image" onClick={() => save.mutate()} disabled={save.isPending || types.isPending} className={`${PILL_VIVID} max-sm:w-11 max-sm:px-0`}>
              <Download size={18} aria-hidden="true" />
              <span className="max-sm:hidden">{save.isPending ? 'Image en cours…' : 'Enregistrer l’image'}</span>
            </button>
          )}
        </div>
      </div>
      <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-6">
        <h1 className="font-display text-[clamp(6rem,10vw,8rem)] leading-[0.8] font-bold tracking-[-0.06em] text-textPrimary">{year}</h1>
        {recap && (
          <dl className="flex flex-wrap items-start gap-x-6 gap-y-4 sm:gap-x-11">
            {yearFigures(recap).map(([figure, word], i) => (
              <div key={word} className="flex flex-col-reverse justify-end">
                <dt className="mt-1 text-textDim">
                  {word}
                  {i === 0 && recap.acquisitionsByType.length > 1 && (
                    <span className="block text-sm">{recap.acquisitionsByType.map((t) => `${t.entityTypeLabel} ${t.count}`).join(' · ')}</span>
                  )}
                </dt>
                <dd className="font-display text-[2rem] leading-none font-bold tracking-[-0.04em] text-textPrimary sm:text-[2.875rem]">{figure}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
      {query.isError && <ErrorBanner message={`Cette année n’a pas pu être chargée : ${query.error.message}`} />}
      {query.isPending && <Squelette lignes={6} />}
      {!!recap?.favorites.length && <Favorites works={recap.favorites} aspect={aspect} />}
      {ownerships.isError && <ErrorBanner message={`Les mois n’ont pas pu être chargés : ${ownerships.error.message}`} />}
      {/* Without the dates, the year still shows all that came in. */}
      {ownerships.isError && !!recap?.works.length && <Month name="Toute l’année" works={recap.works} aspect={aspect} />}
      {!!months?.length && (
        <div className="flex flex-wrap gap-x-6 gap-y-8 sm:gap-x-11">
          {months.map((month) => (
            <Month key={month.name} {...month} aspect={aspect} />
          ))}
        </div>
      )}
    </div>
  )
}

/** The way to the year before or after; nothing when there is none (the bounds are then infinite). */
function OtherYear({ year, before = false }: { year: number; before?: boolean }) {
  if (!Number.isFinite(year)) return null
  return (
    <Link to={`/year/${year}`} className={`${PILL} max-sm:px-3.5`}>
      {before && <ChevronLeft size={16} aria-hidden="true" />}
      {year}
      {!before && <ChevronRight size={16} aria-hidden="true" />}
    </Link>
  )
}

function Favorites({ works, aspect }: { works: YearFavoriteDto[]; aspect: AspectDe }) {
  return (
    <section aria-label="Ce que tu as préféré">
      <h2 className={HEADING}>Ce que tu as préféré</h2>
      <ul className="mt-3.5 grid gap-4 md:grid-cols-3 md:gap-8.5">
        {works.map((work) => (
          <li key={work.entityId}>
            <Link to={`/entity/${work.entityId}`} className="group flex items-center gap-4.5">
              <Couverture objet={{ titre: work.title, couverture: work.coverImageUrl }} titled aspect={aspect(work.entityTypeId)} className={`${COVER} shrink-0`} />
              <span className="min-w-0">
                <span className="block font-display text-[2.75rem] leading-none font-bold tracking-[-0.04em] text-accentText">
                  {work.rating} <span className="sr-only">sur 10</span>
                </span>{' '}
                <span className="mt-1.5 block text-lg leading-tight font-semibold text-textPrimary group-hover:underline">{work.title}</span>{' '}
                {work.comment && <span className="mt-1.5 line-clamp-3 text-[0.9375rem] text-textPrimary">« {work.comment} »</span>}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** What came in during one month, the most gathered first. */
function Month({ name, works, aspect }: YearMonth & { aspect: AspectDe }) {
  return (
    <section aria-label={name} className="max-w-full">
      <h2 className={HEADING}>
        {name} <span className="ml-1 text-lg font-medium tracking-normal text-textDim tabular-nums">{works.reduce((sum, work) => sum + work.count, 0)}</span>
      </h2>
      <ul className="mt-3.5 flex flex-wrap gap-3 sm:gap-4.5">
        {works.map((work) => (
          <li key={work.entityId}>
            <Link
              to={`/entity/${work.entityId}`}
              title={work.title}
              aria-label={work.count > 1 ? `${work.title}, ${work.count} objets` : work.title}
              className="relative block"
            >
              <Couverture objet={{ titre: work.title, couverture: work.coverImageUrl }} aspect={aspect(work.entityTypeId)} className={COVER} />
              {work.count > 1 && (
                <span className="absolute right-1.5 bottom-1.5 rounded-full bg-textPrimary px-2 font-display text-sm font-bold text-background">{work.count}</span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
