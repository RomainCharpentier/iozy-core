import { describe, expect, it } from 'vitest'
import type { SharedSpaceDto } from '@/common/types/share'
import { jaquetteDeFond, lignesCollection } from './espacePartage'

const espace: SharedSpaceDto = {
  favorites: [],
  avatarVersion: null,
  collection: [{ label: 'Manga', items: [{ title: 'Akira', coverImageUrl: 'akira.jpg', editions: [], ownedVolumeCount: 2, totalVolumes: 6 }] }],
  wishlist: [{ title: 'Pluto', coverImageUrl: 'pluto.jpg', addedAt: '2026-11-01' }],
}

describe('the profile in words', () => {
  it('says the progress in words, and never guesses a total', () => {
    const akira = espace.collection[0].items[0]
    expect(lignesCollection({ ...akira, editions: ['Glénat'] })).toEqual(['2 tomes sur 6', 'Glénat'])
    expect(lignesCollection({ ...akira, ownedVolumeCount: 1, totalVolumes: null })).toEqual(['1 tome'])
    expect(lignesCollection({ ...akira, ownedVolumeCount: 0, totalVolumes: null })).toEqual([])
  })

  it('takes the backdrop from the first cover shown', () => {
    expect(jaquetteDeFond(espace)).toBe('akira.jpg')
    expect(jaquetteDeFond({ ...espace, collection: [] })).toBe('pluto.jpg')
    expect(jaquetteDeFond({ ...espace, favorites: [{ title: 'Mononoke', coverImageUrl: 'mononoke.jpg' }] })).toBe('mononoke.jpg')
  })
})
