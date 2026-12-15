import { describe, expect, it } from 'vitest'
import type { SharedSpaceDto } from '@/common/types/share'
import { partsOf, worksCount } from './profileParts'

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
  now: [],
  recent: [],
  tierLists: [{ name: 'Manga', rows: [{ rank: 'S', works: [akira] }] }],
  friends: [],
}

describe('the parts of a profile', () => {
  it('are only those that hold something', () => {
    expect(partsOf(espace).map((p) => [p.label, p.count])).toEqual([
      ['Manga', 1],
      ['Vinyles', 2],
      ['Classements', 1],
    ])
    expect(worksCount(espace)).toBe(3)
  })

  it('have the color of their category, the one chosen by its owner first', () => {
    const [manga, vinyles] = partsOf(espace)
    expect(manga.color).toBe('var(--color-universeManga)')
    expect(vinyles.color).toBe('var(--color-universeViolet)')
  })

  it('never share a key, even with the same name', () => {
    const twice = partsOf({ ...espace, collection: [espace.collection[0], espace.collection[0]] })
    expect(new Set(twice.map((p) => p.key)).size).toBe(twice.length)
  })
})
