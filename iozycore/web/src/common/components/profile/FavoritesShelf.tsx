import { useState, type CSSProperties } from 'react'
import type { SharedFavoriteDto } from '@/common/types/share'
import { ProfileCover } from './ProfileCover'

/**
 * The favorites on one row, a step above the other covers and no more (owner,
 * 2026-12-15). On a wide screen they share its width at one height, each in
 * its own shape; on a smaller one the row scrolls.
 */
export function FavoritesShelf({ works, linked }: { works: SharedFavoriteDto[]; linked: boolean }) {
  return (
    <ul className="rangee-entree defilement-discret -mr-4 flex gap-3 overflow-x-auto pr-4 lg:mr-0 lg:justify-center lg:gap-4.5 lg:overflow-visible lg:pr-0">
      {works.map((work) => (
        <Favorite key={work.entityId} work={work} linked={linked} />
      ))}
    </ul>
  )
}

function Favorite({ work, linked }: { work: SharedFavoriteDto; linked: boolean }) {
  const [ratio, setRatio] = useState(2 / 3)
  return (
    <li
      style={{ '--ratio': ratio } as CSSProperties}
      className="aspect-(--ratio) h-40 shrink-0 lg:h-auto lg:max-w-[calc(var(--ratio)*200px)] lg:min-w-0 lg:shrink lg:grow-(--ratio) lg:basis-0"
    >
      <ProfileCover work={work} linked={linked} className="h-full" imageClassName="h-full w-full" loading="eager" onShape={setRatio} />
    </li>
  )
}
