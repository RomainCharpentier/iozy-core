import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { getEntityTierSummary } from '@/common/api/tierLists'
import { Carte } from '@/common/components/Carte'
import { ErrorBanner } from '@/common/components/ErrorBanner'
import { TierBadge } from '@/common/components/TierBadge'
import { queryKeys } from '@/common/lib/queryKeys'

/** The personal lists where this work is really ranked; nothing at all when there is none. */
export function TierSummarySection({ entityId }: { entityId: string }) {
  const summaryQuery = useQuery({
    queryKey: queryKeys.tierLists.entitySummary(entityId),
    queryFn: () => getEntityTierSummary(entityId),
  })
  // A failed load is not "ranked nowhere".
  if (summaryQuery.isError) return <ErrorBanner message={`Classements indisponibles : ${summaryQuery.error.message}`} />
  if (!summaryQuery.data?.customRanks.length) return null

  return (
    <Carte>
      <section className="flex flex-col gap-4">
        <h3 className="font-display text-corps font-semibold text-textPrimary">Mes classements</h3>
        <div className="flex flex-col gap-1">
          {summaryQuery.data.customRanks.map((entry) => (
            <Link
              key={entry.tierListId}
              to={`/tier-lists/${entry.tierListId}`}
              className="flex min-h-11 items-center gap-2.5 rounded-lg py-1 text-sm text-textPrimary transition-colors hover:text-accentText"
            >
              <TierBadge rank={entry.rank} size="compact" />
              {entry.tierListName}
            </Link>
          ))}
        </div>
      </section>
    </Carte>
  )
}
