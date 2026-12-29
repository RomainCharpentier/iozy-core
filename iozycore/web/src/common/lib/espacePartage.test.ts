import { describe, expect, it } from 'vitest'
import type { SharedSpaceDto } from '@/common/types/share'
import { jaquetteDeFond, lignesCollection, moisDe } from './espacePartage'

const espace: SharedSpaceDto = {
  favorites: [],
  avatarVersion: null,
  collection: [{ label: 'Manga', code: 'MANGA', colorKey: null, items: [{ entityId: 'akira', title: 'Akira', coverImageUrl: 'akira.jpg', editions: [], ownedVolumeCount: 2, totalVolumes: 6 }] }],
  wishlist: [{ entityId: 'pluto', title: 'Pluto', coverImageUrl: 'pluto.jpg', addedAt: '2026-11-01' }],
  memberSince: null,
  copies: 2,
  activity: [],
  newestFirst: [],
  ratings: {},
  tierLists: [],
  friends: [],
}

describe('the profile in words', () => {
  it('says the progress in words, and never guesses a total', () => {
    const akira = espace.collection[0].items[0]
    expect(lignesCollection({ ...akira, editions: ['Glénat'] })).toEqual(['2 tomes sur 6', 'Glénat'])
    expect(lignesCollection({ ...akira, ownedVolumeCount: 1, totalVolumes: null })).toEqual(['1 tome'])
    expect(lignesCollection({ ...akira, ownedVolumeCount: 0, totalVolumes: null })).toEqual([])
  })

  it('says a month in words, from a month or a day', () => {
    expect(moisDe('2025-07')).toBe('juillet 2025')
    expect(moisDe('2026-12-03')).toBe('décembre 2026')
  })

  it('takes the backdrop from the first cover shown', () => {
    expect(jaquetteDeFond(espace)).toBe('akira.jpg')
    expect(jaquetteDeFond({ ...espace, collection: [] })).toBe('pluto.jpg')
    expect(jaquetteDeFond({ ...espace, favorites: [{ entityId: 'mononoke', title: 'Mononoke', coverImageUrl: 'mononoke.jpg' }] })).toBe('mononoke.jpg')
  })
})
