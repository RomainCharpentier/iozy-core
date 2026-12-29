import { useState } from 'react'
import { TexteCoupe } from '@/common/components/TexteCoupe'
import { lignesCollection } from '@/common/lib/espacePartage'
import type { SharedCollectionItemDto, SharedFavoriteDto } from '@/common/types/share'
import { ProfileCover } from './ProfileCover'
import { RatingBadge } from './RatingBadge'

/** What a page shows at once: a collection of hundreds must not load all its covers. */
const FIRST = 30

/** The works in their own shapes, each with its title, what is owned of it, and its rating. */
export function CoverGrid({
  label,
  works,
  ratings,
  categories,
  linked,
}: {
  label: string
  works: (SharedFavoriteDto | SharedCollectionItemDto)[]
  ratings: Record<string, number>
  /** The category of each owned work, said under the ones that have no volumes. */
  categories: Record<string, string>
  linked: boolean
}) {
  const [all, setAll] = useState(false)
  // One more than the page is not worth a button.
  const shown = all || works.length <= FIRST + 5 ? works : works.slice(0, FIRST)
  return (
    <>
      <ul aria-label={label} className="flex flex-wrap gap-x-4 gap-y-6 sm:gap-x-6.5 sm:gap-y-7.5">
        {shown.map((work) => {
          const rating = ratings[work.entityId]
          const under = ('ownedVolumeCount' in work && lignesCollection(work)[0]) || categories[work.entityId]
          return (
            // As wide as its cover: the words under it never push it.
            <li key={work.entityId} className="flex w-min flex-col gap-2.5">
              <div className="relative w-max">
                <ProfileCover work={work} linked={linked} className="h-36 sm:h-49" imageClassName="h-full w-auto min-w-20 sm:min-w-28" flight={`oeuvre-${work.entityId}`} />
                {rating !== undefined && <RatingBadge rating={rating} className="pointer-events-none absolute -right-1.5 -bottom-1.5" />}
              </div>
              <div data-vol={`legende-${work.entityId}`} className="w-0 min-w-full">
                <TexteCoupe as="p" texte={work.title} className="truncate text-[0.9375rem] font-semibold text-textPrimary" />
                {under && <TexteCoupe as="p" texte={under} className="truncate text-sm text-textDim" />}
              </div>
            </li>
          )
        })}
      </ul>
      {shown.length < works.length && (
        <button type="button" onClick={() => setAll(true)} className="btn-secondaire self-start">
          Voir les {works.length}
        </button>
      )}
    </>
  )
}
