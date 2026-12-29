import { describe, expect, it } from 'vitest'
import type { SharedSpaceDto } from '@/common/types/share'
import { ALL, allParts, listOf, OTHERS, partsOf, sorted, sortIn, sortsOf, WISHES, worksCount } from './profileParts'

const akira = { entityId: 'akira', title: 'Akira', coverImageUrl: null, editions: [], ownedVolumeCount: 2, totalVolumes: 6 }
const espace: SharedSpaceDto = {
  favorites: [],
  avatarVersion: null,
  collection: [
    { label: 'Manga', code: 'MANGA', colorKey: null, items: [akira] },
    { label: 'Vinyles', code: 'VINYLES', colorKey: 'violet', items: [akira, akira] },
  ],
  wishlist: [],
  memberSince: null,
  copies: 1,
  activity: [],
  newestFirst: [],
  ratings: {},
  tierLists: [{ name: 'Manga', rows: [{ rank: 'S', works: [akira] }] }],
  friends: [],
}

describe('the parts of a profile', () => {
  it('are only those that hold something, the fullest category first', () => {
    expect(partsOf(espace).map((p) => [p.label, p.count])).toEqual([
      ['Vinyles', 2],
      ['Manga', 1],
    ])
    expect(worksCount(espace)).toBe(3)
  })

  it('gather the smaller categories past the fifth, unless only one would be left', () => {
    const of = (n: number) =>
      partsOf({
        ...espace,
        tierLists: [],
        collection: Array.from({ length: n }, (_, i) => ({ label: `C${i}`, code: `C${i}`, colorKey: null, items: Array(i + 1).fill(akira) })),
      })
    expect(of(6).map((p) => p.label)).toEqual(['C5', 'C4', 'C3', 'C2', 'C1', 'C0'])

    const eight = of(8)
    expect(eight.map((p) => p.label)).toEqual(['C7', 'C6', 'C5', 'C4', 'C3', 'Autres catégories'])
    const others = eight.find((p) => p.key === OTHERS)
    expect(others?.inside?.map((p) => p.label)).toEqual(['C2', 'C1', 'C0'])
    expect(others?.count).toBe(6)
    expect(allParts(eight)).toHaveLength(9)
  })

  it('never share a key, even with the same name', () => {
    const twice = partsOf({ ...espace, collection: [espace.collection[0], espace.collection[0]] })
    expect(new Set(twice.map((p) => p.key)).size).toBe(twice.length)
  })
})

describe('the orders of the works', () => {
  const work = (title: string) => ({ ...akira, entityId: title, title })
  const works = [work('Berserk'), work('Akira'), work('Dorohedoro')]
  const data: SharedSpaceDto = {
    ...espace,
    collection: [{ label: 'Manga', code: 'MANGA', colorKey: null, items: works }],
    newestFirst: ['Dorohedoro', 'Berserk'],
    ratings: { Berserk: 9, Akira: 10 },
    tierLists: [{ name: 'Seinen', rows: [{ rank: 'S', works: [work('Berserk')] }] }],
  }
  const titles = (sort: string) => sorted(data, works, sort).map((w) => w.title)

  it('put what has no rating and no date at the end', () => {
    expect(titles('note')).toEqual(['Akira', 'Berserk', 'Dorohedoro'])
    expect(titles('recents')).toEqual(['Dorohedoro', 'Berserk', 'Akira'])
    expect(titles('titre')).toEqual(['Akira', 'Berserk', 'Dorohedoro'])
  })

  it('offer the ratings only when there are some, and a list only where it ranks something', () => {
    expect(sortsOf(data, works, ALL).map((s) => s.label)).toEqual(['Récents', 'Note', 'Titre', 'Seinen'])
    expect(sortsOf({ ...data, ratings: {} }, [work('Akira')], 'manga').map((s) => s.label)).toEqual(['Récents', 'Titre'])
    expect(sortsOf(data, [], WISHES).map((s) => s.label)).toEqual(['Récents', 'Titre'])
  })

  it('fall back to the ratings, then to the first order, when the one asked is not there', () => {
    expect(sortIn(sortsOf(data, works, ALL), 'liste-7')).toBe('note')
    expect(sortIn(sortsOf(data, [], WISHES), 'note')).toBe('recents')
    expect(listOf(data, 'liste-0')?.name).toBe('Seinen')
    expect(listOf(data, 'note')).toBeNull()
  })

  it('put the last wish first', () => {
    const wish = (title: string, addedAt: string) => ({ entityId: title, title, coverImageUrl: null, addedAt })
    const wishes = [wish('Azul', '2026-01-02'), wish('Pluto', '2026-11-01')]
    expect(sorted(data, wishes, 'recents').map((w) => w.title)).toEqual(['Pluto', 'Azul'])
  })
})
