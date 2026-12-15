import { describe, expect, it } from 'vitest'
import type { SharedSpaceDto } from '@/common/types/share'
import { isProfilePath, menuEntries, partAt, rankingEntries, slugsOf } from './profileParts'

const akira = { entityId: 'akira', title: 'Akira', coverImageUrl: null, editions: [], ownedVolumeCount: 2, totalVolumes: 6 }
const espace: SharedSpaceDto = {
  favorites: [],
  avatarVersion: null,
  collection: [{ label: 'Jeu de société', items: [akira] }],
  wishlist: [],
  memberSince: null,
  copies: 1,
  now: [],
  recent: [],
  tierLists: [
    { name: 'Manga', rows: [{ rank: 'S', works: [akira] }] },
    { name: 'manga !', rows: [{ rank: 'A', works: [akira] }] },
  ],
  friends: [],
}

describe('the addresses of the parts', () => {
  it('are plain words, and never the same twice', () => {
    expect(slugsOf(['Jeu de société', 'Coups de cœur 2025', 'Manga', 'manga !', '???', '漫画'])).toEqual([
      'jeu-de-societe',
      'coups-de-coeur-2025',
      'manga',
      'manga-2',
      'sans-nom',
      '漫画',
    ])
  })

  it('each open what their entry names', () => {
    const second = rankingEntries(espace, '/u/lea')[1]
    expect(second.to).toBe('/u/lea/classements/manga-2')
    expect(partAt(espace, 'classements', 'manga-2')).toMatchObject({ index: 1, list: { name: 'manga !' } })
    expect(partAt(espace, 'classements', undefined)).toMatchObject({ index: 0 })
    expect(partAt(espace, 'collection', 'jeu-de-societe')).toMatchObject({ label: 'Jeu de société' })
  })

  it('open nothing when they name nothing', () => {
    expect(partAt(espace, 'collection', 'manga')).toBeNull()
    expect(partAt(espace, 'collection', undefined)).toBeNull()
    expect(partAt(espace, 'classements', 'seinen')).toBeNull()
    expect(partAt(espace, 'envies', undefined)).toBeNull()
    expect(partAt(espace, 'prix', undefined)).toBeNull()
  })

  it('appear in the menu only when they hold something', () => {
    expect(menuEntries(espace, '/profile').map((e) => e.label)).toEqual(['Jeu de société', 'Classements'])
  })
})

describe('isProfilePath', () => {
  it('covers Profil and its parts, not the import tool', () => {
    expect(['/profile', '/profile/', '/profile/collection/manga', '/profile/envies'].every(isProfilePath)).toBe(true)
    expect(['/profile/import', '/profiles', '/'].some(isProfilePath)).toBe(false)
  })
})
