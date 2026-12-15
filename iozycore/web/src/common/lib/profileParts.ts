import type { SharedCollectionItemDto, SharedFavoriteDto, SharedSpaceDto, SharedTierListDto } from '@/common/types/share'

/**
 * The parts of a profile, each with its own address under the page:
 * /u/pseudo/collection/manga, /u/pseudo/classements/manga, /u/pseudo/envies.
 */

/** "Jeu de société" -> "jeu-de-societe". */
function slug(name: string): string {
  return (
    name
      .normalize('NFD')
      .replace(/\p{M}/gu, '')
      .toLowerCase()
      .replace(/œ/g, 'oe')
      .replace(/[^\p{L}\p{N}]+/gu, '-')
      .replace(/^-|-$/g, '') || 'sans-nom'
  )
}

/** One address per name, in order: a second "Manga" (a personal list) becomes "manga-2". */
export function slugsOf(names: string[]): string[] {
  const taken = new Set<string>()
  return names.map((name) => {
    const base = slug(name)
    let free = base
    for (let i = 2; taken.has(free); i++) free = `${base}-${i}`
    taken.add(free)
    return free
  })
}

export interface ProfileEntry {
  key: string
  label: string
  count: number
  to: string
}

export function worksCount(data: SharedSpaceDto): number {
  return data.collection.reduce((n, u) => n + u.items.length, 0)
}

export function universeEntries(data: SharedSpaceDto, base: string): ProfileEntry[] {
  const slugs = slugsOf(data.collection.map((u) => u.label))
  return data.collection.map((u, i) => ({
    key: `collection/${slugs[i]}`,
    label: u.label,
    count: u.items.length,
    to: `${base}/collection/${slugs[i]}`,
  }))
}

export function rankingEntries(data: SharedSpaceDto, base: string): ProfileEntry[] {
  const slugs = slugsOf(data.tierLists.map((l) => l.name))
  return data.tierLists.map((l, i) => ({
    key: slugs[i],
    label: l.name,
    count: l.rows.reduce((n, r) => n + r.works.length, 0),
    to: `${base}/classements/${slugs[i]}`,
  }))
}

/** The figures of the header, which are its menu: only what holds something. */
export function menuEntries(data: SharedSpaceDto, base: string): ProfileEntry[] {
  return [
    ...universeEntries(data, base),
    { key: 'classements', label: 'Classements', count: data.tierLists.length, to: `${base}/classements` },
    { key: 'envies', label: 'Envies', count: data.wishlist.length, to: `${base}/envies` },
  ].filter((e) => e.count > 0)
}

export type ProfilePart =
  | { kind: 'works'; key: string; label: string; works: (SharedFavoriteDto | SharedCollectionItemDto)[] }
  | { kind: 'ranking'; key: 'classements'; index: number; list: SharedTierListDto }

/** What an address under the profile shows; null when it names nothing (a category since emptied, a typo). */
export function partAt(data: SharedSpaceDto, part: string, name: string | undefined): ProfilePart | null {
  if (part === 'collection' && name) {
    const universe = data.collection[slugsOf(data.collection.map((u) => u.label)).indexOf(name)]
    return universe ? { kind: 'works', key: `collection/${name}`, label: universe.label, works: universe.items } : null
  }
  if (part === 'classements') {
    const index = name ? slugsOf(data.tierLists.map((l) => l.name)).indexOf(name) : 0
    const list = data.tierLists[index]
    return list ? { kind: 'ranking', key: 'classements', index, list } : null
  }
  if (part === 'envies' && !name && data.wishlist.length > 0) return { kind: 'works', key: 'envies', label: 'Envies', works: data.wishlist }
  if (part === 'favoris' && !name && data.favorites.length > 0) return { kind: 'works', key: 'favoris', label: 'Favoris', works: data.favorites }
  return null
}

/** Profil and its parts, not the import tool that lives under the same address. */
export function isProfilePath(pathname: string): boolean {
  return /^\/profile(\/(?!import(\/|$))|$)/.test(pathname)
}
