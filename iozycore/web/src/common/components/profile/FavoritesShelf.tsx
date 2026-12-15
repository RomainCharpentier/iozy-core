import { useState, type CSSProperties } from 'react'
import type { SharedFavoriteDto } from '@/common/types/share'
import { ProfileCover } from './ProfileCover'

/** Two rows past this many: below, one row keeps every cover large. */
const ONE_ROW = 7

/**
 * The favorites, large. On a wide screen the covers of a row share its width
 * at one height, each in its own shape; on a phone they follow one another on
 * a single line that scrolls.
 */
export function FavoritesShelf({ works, linked }: { works: SharedFavoriteDto[]; linked: boolean }) {
  const half = works.length > ONE_ROW ? Math.ceil(works.length / 2) : works.length
  const rows = [works.slice(0, half), works.slice(half)].filter((r) => r.length > 0)
  return (
    <div className="defilement-discret -mr-4 flex gap-3 overflow-x-auto pr-4 sm:mr-0 sm:flex-col sm:gap-4 sm:overflow-visible sm:pr-0">
      {rows.map((row) => (
        <ul key={row[0].entityId} className="flex gap-3 sm:gap-4">
          {row.map((work) => (
            <Favorite key={work.entityId} work={work} linked={linked} />
          ))}
        </ul>
      ))}
    </div>
  )
}

function Favorite({ work, linked }: { work: SharedFavoriteDto; linked: boolean }) {
  const [ratio, setRatio] = useState(2 / 3)
  return (
    <li
      style={{ '--ratio': ratio } as CSSProperties}
      className="aspect-(--ratio) h-52 shrink-0 sm:h-auto sm:max-w-[calc(var(--ratio)*460px)] sm:min-w-0 sm:shrink sm:grow-(--ratio) sm:basis-0"
    >
      <ProfileCover work={work} linked={linked} className="h-full" imageClassName="h-full w-full" loading="eager" onShape={setRatio} />
    </li>
  )
}
