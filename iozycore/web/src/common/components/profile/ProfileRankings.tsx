import { TexteCoupe } from '@/common/components/TexteCoupe'
import { TierBadge } from '@/common/components/TierBadge'
import type { SharedTierListDto } from '@/common/types/share'
import { ProfileCover } from './ProfileCover'

/** The rankings side by side, small; or one of them in full, with a way to the others. */
export function ProfileRankings({
  lists,
  open,
  linked,
  onOpen,
}: {
  lists: SharedTierListDto[]
  /** The ranking shown in full, null for all of them small. */
  open: number | null
  linked: boolean
  onOpen: (index: number) => void
}) {
  if (open === null) {
    return (
      <ul className="defilement-discret -mr-4 flex gap-6 overflow-x-auto pr-4 sm:mr-0 sm:grid sm:grid-cols-[repeat(auto-fill,minmax(230px,1fr))] sm:gap-x-8 sm:overflow-visible sm:pr-0">
        {lists.map((list, i) => (
          <li key={i} className="w-52 min-w-0 shrink-0 sm:w-auto">
            {/* Small here, whole behind: the ranking opens, not its covers. */}
            <button
              type="button"
              onClick={() => onOpen(i)}
              aria-label={`Classement ${list.name}`}
              className="flex h-full w-full flex-col items-stretch text-left transition-[filter] hover:brightness-110"
            >
              <span data-vol={`nom-${i}`} className="mb-3 block">
                <TexteCoupe as="span" texte={list.name} className="block truncate text-base font-semibold text-textPrimary" />
              </span>
              <span className="flex flex-col gap-1">
                {list.rows.slice(0, 3).map((row) => (
                  <span key={row.rank} className="flex h-11 items-center gap-1 overflow-hidden">
                    <span data-vol={`rang-${i}-${row.rank}`} className="shrink-0">
                      <TierBadge rank={row.rank} size="compact" className="!h-11 !w-7 !rounded" />
                    </span>
                    {row.works.slice(0, 8).map((work) => (
                      <ProfileCover
                        key={work.entityId}
                        work={work}
                        linked={false}
                        className="h-11 shrink-0"
                        imageClassName="h-full w-auto min-w-7"
                        flight={`rang-${i}-${work.entityId}`}
                      />
                    ))}
                  </span>
                ))}
              </span>
            </button>
          </li>
        ))}
      </ul>
    )
  }

  const list = lists[open]
  return (
    <div className="flex flex-col gap-5">
      {lists.length > 1 && (
        <div role="group" aria-label="Classements" className="defilement-discret flex items-center gap-1 overflow-x-auto">
          {lists.map((other, i) => (
            <button
              key={i}
              type="button"
              data-vol={`nom-${i}`}
              aria-pressed={i === open}
              onClick={() => onOpen(i)}
              className={`inline-flex min-h-11 shrink-0 items-center rounded-full px-4 text-sm font-semibold whitespace-nowrap transition-colors ${
                i === open ? 'bg-(--u) text-background' : 'text-textPrimary hover:bg-softBtn'
              }`}
            >
              {other.name}
            </button>
          ))}
        </div>
      )}
      <ol aria-label={list.name}>
        {list.rows.map((row) => (
          <li key={row.rank} aria-label={`Rang ${row.rank}`} className="mb-1 flex min-h-24 gap-4 lg:min-h-31">
            <span data-vol={`rang-${open}-${row.rank}`} className="w-14 shrink-0 lg:w-21">
              <TierBadge rank={row.rank} size="rangee" />
            </span>
            <ul className="flex min-w-0 flex-1 flex-wrap items-center gap-2.5 border-b border-line py-2">
              {row.works.map((work) => (
                <li key={work.entityId} className="h-20 lg:h-26">
                  <ProfileCover work={work} linked={linked} className="h-full" flight={`rang-${open}-${work.entityId}`} />
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
    </div>
  )
}
