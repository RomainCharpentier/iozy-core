import type { SharedCollectionItemDto, SharedFavoriteDto, SharedSpaceDto } from '@/common/types/share'
import { getEntityTypeVisual } from '@/common/lib/entityTypeVisuals'

/** As many as one row holds; the server refuses the next one (FavoriteWorks.MAX). */
export const FAVORITES_MAX = 10

export const ALL = 'tout'
export const RANKINGS = 'classements'
export const WISHES = 'envies'
export const OTHERS = 'autres'

/** The fullest categories have their own figure and panel; past one more, the others share one. */
const SHOWN = 5

/** A part of the profile: a figure of the menu, and the panel it opens. */
export interface ProfilePart {
  key: string
  label: string
  count: number
  /** Empty for the rankings, which are lists. */
  works: (SharedFavoriteDto | SharedCollectionItemDto)[]
  /** The categories this part holds: only for "Autres catégories". */
  inside?: ProfilePart[]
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
  const categories = data.collection
    .map((u, i) => ({
      key: `categorie-${i}`,
      label: u.label,
      count: u.items.length,
      works: u.items,
      color: getEntityTypeVisual(u).color,
    }))
    .sort((a, b) => b.count - a.count)
  const shown = categories.length > SHOWN + 1 ? SHOWN : categories.length
  const others = categories.slice(shown)
  return [
    ...categories.slice(0, shown),
    { key: WISHES, label: 'Envies', count: data.wishlist.length, works: data.wishlist, color: 'var(--color-universeRose)' },
    {
      key: OTHERS,
      label: 'Autres catégories',
      count: others.reduce((n, part) => n + part.count, 0),
      works: [],
      inside: others,
      color: 'var(--color-universeArdoise)',
    },
    { key: RANKINGS, label: 'Classements', count: data.tierLists.length, works: [], color: 'var(--color-universeBook)' },
  ].filter((part) => part.count > 0)
}

/** Every part that can be open, those held by another included. */
export function allParts(parts: ProfilePart[]): ProfilePart[] {
  return parts.flatMap((part) => [part, ...(part.inside ?? [])])
}
