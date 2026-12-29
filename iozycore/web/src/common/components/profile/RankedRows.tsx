import { TierBadge } from '@/common/components/TierBadge'
import type { SharedTierListDto } from '@/common/types/share'
import { ProfileCover } from './ProfileCover'

/** A list its owner ranked: a row per letter, the best first. `only`: the works of the open category. */
export function RankedRows({ list, only, linked }: { list: SharedTierListDto; only: Set<string> | null; linked: boolean }) {
  const rows = list.rows
    .map((row) => ({ ...row, works: only ? row.works.filter((work) => only.has(work.entityId)) : row.works }))
    .filter((row) => row.works.length > 0)
  return (
    <ol aria-label={list.name}>
      {rows.map((row) => (
        <li key={row.rank} aria-label={`Rang ${row.rank}`} className="mb-1 flex min-h-24 gap-4 lg:min-h-31">
          <span className="w-14 shrink-0 lg:w-21">
            <TierBadge rank={row.rank} size="rangee" />
          </span>
          <ul className="flex min-w-0 flex-1 flex-wrap items-center gap-2.5 border-b border-line py-2">
            {row.works.map((work) => (
              <li key={work.entityId}>
                <ProfileCover work={work} linked={linked} className="h-20 lg:h-26" flight={`oeuvre-${work.entityId}`} />
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ol>
  )
}
