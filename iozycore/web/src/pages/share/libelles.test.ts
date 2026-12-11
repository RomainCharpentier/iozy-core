import { describe, expect, it } from 'vitest'
import type { SharedSpaceDto } from '@/common/types/share'
import { jaquetteDeFond, resumeEspace } from './libelles'

const espace: SharedSpaceDto = {
  collection: [{ label: 'Manga', items: [{ title: 'Akira', coverImageUrl: 'akira.jpg', editions: [], ownedVolumeCount: 2, totalVolumes: 6 }] }],
  wishlist: [{ title: 'Pluto', coverImageUrl: 'pluto.jpg', addedAt: '2026-11-01' }],
}

describe('the public page in words', () => {
  it('counts what is shown and says it is read-only', () => {
    expect(resumeEspace(espace)).toBe('1 œuvre · 1 catégorie · 1 envie · en lecture seule')
    expect(resumeEspace({ collection: [], wishlist: espace.wishlist })).toBe('0 œuvre · 1 envie · en lecture seule')
  })

  it('takes the backdrop from the first cover shown', () => {
    expect(jaquetteDeFond(espace)).toBe('akira.jpg')
    expect(jaquetteDeFond({ collection: [], wishlist: espace.wishlist })).toBe('pluto.jpg')
  })
})
