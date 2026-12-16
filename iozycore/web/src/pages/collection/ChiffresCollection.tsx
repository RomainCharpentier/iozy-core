import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { getStats } from '@/common/api/insights'
import { useNow } from '@/common/hooks/useNow'
import { queryKeys } from '@/common/lib/queryKeys'
import { ErrorBanner } from '@/common/components/ErrorBanner'
import { Squelette } from '@/common/components/Squelette'
import { CollectionTimelineSection } from './CollectionTimelineSection'
import { CollectionValueSection } from './CollectionValueSection'

/**
 * The figures of the collection, unfolded under its figure (A-26): what the
 * Statistiques page showed, in the column of Collection.
 */
export function ChiffresCollection() {
  const year = useNow().getFullYear()
  // Never cached: stale figures make no sense.
  const statsQuery = useQuery({ queryKey: queryKeys.insights.stats, queryFn: getStats, staleTime: 0, gcTime: 0 })
  const stats = statsQuery.data
  const plusGrand = Math.max(1, ...(stats?.byType.map((type) => type.activeOwnershipCount) ?? []))

  return (
    <div className="flex flex-col gap-8">
      {statsQuery.isError && <ErrorBanner message={statsQuery.error.message} />}
      {statsQuery.isPending && <Squelette lignes={3} />}

      {stats && (
        <section className="flex flex-col gap-3">
          <h2 className="surtitre text-textDim">Par catégorie</h2>
          <ul className="flex flex-col gap-2">
            {stats.byType.map((type) => (
              <li key={type.entityTypeCode} className="text-corps grid grid-cols-[minmax(0,9rem)_1fr_auto] items-center gap-3">
                <span className="truncate text-textPrimary">{type.entityTypeLabel}</span>
                <span aria-hidden="true">
                  <span
                    className="iozy-teinte block h-2 bg-vive"
                    style={{ width: `${(type.activeOwnershipCount / plusGrand) * 100}%` }}
                  />
                </span>
                <span className="font-semibold text-textPrimary tabular-nums">{type.activeOwnershipCount}</span>
              </li>
            ))}
          </ul>
          <p className="text-secondaire text-textDim">
            {compte(stats.wishlistCount, 'envie', 'Aucune envie')} ·{' '}
            {compte(stats.experiencesThisYear, 'expérience', 'aucune expérience')} cette année
          </p>
          <Link to={`/year/${year}`} className="inline-flex min-h-11 items-center self-start font-semibold text-accent hover:underline">
            Ton année {year} →
          </Link>
        </section>
      )}

      <CollectionValueSection />
      <CollectionTimelineSection />

      {stats && stats.topTags.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="surtitre text-textDim">Tags les plus utilisés</h2>
          <ul className="flex flex-wrap gap-x-5 gap-y-1.5">
            {stats.topTags.map((tag) => (
              <li key={tag.label} className="text-corps flex items-baseline gap-2">
                <span className="text-textPrimary">{tag.label}</span>
                <span className="text-faint tabular-nums">{tag.count}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

/** "3 envies", and a word for zero (A-28). */
function compte(nombre: number, mot: string, zero: string): string {
  if (nombre === 0) return zero
  return `${nombre} ${mot}${nombre > 1 ? 's' : ''}`
}
