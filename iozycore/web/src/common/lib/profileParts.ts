import type { SharedCollectionItemDto, SharedFavoriteDto, SharedSpaceDto } from '@/common/types/share'
import { getEntityTypeVisual } from '@/common/lib/entityTypeVisuals'

/** As many as one row holds; the server refuses the next one (FavoriteWorks.MAX). */
export const FAVORITES_MAX = 10

export const ALL = 'tout'
export const RANKINGS = 'classements'
export const WISHES = 'envies'

/** A part of the profile: a figure of the menu, and the panel it opens. */
export interface ProfilePart {
  key: string
  label: string
  count: number
  /** Empty for the rankings, which are lists. */
  works: (SharedFavoriteDto | SharedCollectionItemDto)[]
  /** A CSS color readable on the background of both themes, so the background is readable on it. */
  color: string
}

export function worksCount(data: SharedSpaceDto): number {
  return data.collection.reduce((n, u) => n + u.items.length, 0)
}

/**
 * The parts that hold something, the fullest category first. A category has
 * the color it has in Collection.
 */
export function partsOf(data: SharedSpaceDto): ProfilePart[] {
  return [
    ...data.collection
      .map((u, i) => ({
        key: `categorie-${i}`,
        label: u.label,
        count: u.items.length,
        works: u.items,
        color: getEntityTypeVisual(u).color,
      }))
      .sort((a, b) => b.count - a.count),
    { key: WISHES, label: 'Envies', count: data.wishlist.length, works: data.wishlist, color: 'var(--color-universeRose)' },
    { key: RANKINGS, label: 'Classements', count: data.tierLists.length, works: [], color: 'var(--color-universeBook)' },
  ].filter((part) => part.count > 0)
}
