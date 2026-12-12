import { describe, expect, it } from 'vitest'
import type { SharedSpaceDto } from '@/common/types/share'
import { jaquetteDeFond, lignesCollection, moisDe, plusAvancees, seriesCompletes } from './espacePartage'

const espace: SharedSpaceDto = {
  favorites: [],
  avatarVersion: null,
  collection: [{ label: 'Manga', items: [{ entityId: 'akira', title: 'Akira', coverImageUrl: 'akira.jpg', editions: [], ownedVolumeCount: 2, totalVolumes: 6 }] }],
  wishlist: [{ entityId: 'pluto', title: 'Pluto', coverImageUrl: 'pluto.jpg', addedAt: '2026-11-01' }],
  memberSince: null,
  copies: 2,
  now: [],
  recent: [],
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

  it('ranks the works closest to complete, only with a known total', () => {
    const item = espace.collection[0].items[0]
    const avancees = plusAvancees(
      {
        ...espace,
        collection: [
          { label: 'Manga', items: [item, { ...item, title: 'Pluto', ownedVolumeCount: 8, totalVolumes: 8 }] },
          { label: 'Jeu vidéo', items: [{ ...item, title: 'Hades', ownedVolumeCount: 0, totalVolumes: null }] },
        ],
      },
      5,
    )
    expect(avancees.map((a) => a.item.title)).toEqual(['Pluto', 'Akira'])
  })

  it('counts a series complete only with a known total, all owned', () => {
    const item = { entityId: 'x', title: 'X', coverImageUrl: null, editions: [], ownedVolumeCount: 6 }
    expect(
      seriesCompletes({
        ...espace,
        collection: [{ label: 'Manga', items: [{ ...item, totalVolumes: 6 }, { ...item, totalVolumes: 7 }, { ...item, totalVolumes: null }] }],
      }),
    ).toBe(1)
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
