import type { SharedCollectionItemDto, SharedFavoriteDto, SharedSpaceDto } from '@/common/types/share'

/** As many as one row holds; the server refuses the next one (FavoriteWorks.MAX). */
export const FAVORITES_MAX = 10

export const ALL = 'tout'
export const WISHES = 'envies'
export const OTHERS = 'autres'

/** The fullest categories have their own figure; past one more, the others share one. */
const SHOWN = 5

/** A part of the profile: a figure of the menu, and the works it shows. */
export interface ProfilePart {
  key: string
  label: string
  count: number
  works: (SharedFavoriteDto | SharedCollectionItemDto)[]
  /** The categories this part holds: only for "Autres catégories". */
  inside?: ProfilePart[]
}

export function worksCount(data: SharedSpaceDto): number {
  return data.collection.reduce((n, u) => n + u.items.length, 0)
}

/** The parts that hold something, the fullest category first. */
export function partsOf(data: SharedSpaceDto): ProfilePart[] {
  const categories = data.collection
    .map((u, i) => ({
      key: `categorie-${i}`,
      label: u.label,
      count: u.items.length,
      works: u.items,
    }))
    .sort((a, b) => b.count - a.count)
  const shown = categories.length > SHOWN + 1 ? SHOWN : categories.length
  const others = categories.slice(shown)
  return [
    ...categories.slice(0, shown),
    { key: WISHES, label: 'Envies', count: data.wishlist.length, works: data.wishlist },
    {
      key: OTHERS,
      label: 'Autres catégories',
      count: others.reduce((n, part) => n + part.count, 0),
      works: [],
      inside: others,
    },
  ].filter((part) => part.count > 0)
}

/** Every part that can be open, those held by another included. */
export function allParts(parts: ProfilePart[]): ProfilePart[] {
  return parts.flatMap((part) => [part, ...(part.inside ?? [])])
}

/** What orders the works: the three plain orders, or a list its owner ranked ("liste-0"). */
export interface ProfileSort {
  key: string
  label: string
}

const NEWEST = 'recents'
const RATING = 'note'
const TITLE = 'titre'

type Work = ProfilePart['works'][number]

/** The orders that say something here: no rating to read, no order by rating. */
export function sortsOf(data: SharedSpaceDto, works: Work[], part: string): ProfileSort[] {
  const dated = part === WISHES || data.newestFirst.length > 0
  const here = new Set(works.map((work) => work.entityId))
  return [
    ...(dated ? [{ key: NEWEST, label: 'Récents' }] : []),
    ...(part !== WISHES && works.some((work) => data.ratings[work.entityId] !== undefined) ? [{ key: RATING, label: 'Note' }] : []),
    { key: TITLE, label: 'Titre' },
    ...data.tierLists.flatMap((list, i) =>
      part === ALL || list.rows.some((row) => row.works.some((work) => here.has(work.entityId))) ? [{ key: `liste-${i}`, label: list.name }] : [],
    ),
  ]
}

/** The order asked for when the part has it, else the best rated first, else its first one. */
export function sortIn(sorts: ProfileSort[], asked: string): string {
  return (sorts.find((s) => s.key === asked) ?? sorts.find((s) => s.key === RATING) ?? sorts[0]).key
}

/** The list a sort names, or null for a plain order. */
export function listOf(data: SharedSpaceDto, sort: string) {
  return sort.startsWith('liste-') ? (data.tierLists[Number(sort.slice(6))] ?? null) : null
}

export function sorted(data: SharedSpaceDto, works: Work[], sort: string): Work[] {
  const byTitle = [...works].sort((a, b) => a.title.localeCompare(b.title, 'fr'))
  // The sort is stable: works of the same rank stay by title.
  if (sort === RATING) return byTitle.sort((a, b) => (data.ratings[b.entityId] ?? -1) - (data.ratings[a.entityId] ?? -1))
  if (sort !== NEWEST) return byTitle
  const place = new Map(data.newestFirst.map((id, i) => [id, i]))
  const added = (work: Work) => ('addedAt' in work ? String(work.addedAt) : '')
  return byTitle.sort(
    (a, b) => added(b).localeCompare(added(a)) || (place.get(a.entityId) ?? Infinity) - (place.get(b.entityId) ?? Infinity) || 0,
  )
}
