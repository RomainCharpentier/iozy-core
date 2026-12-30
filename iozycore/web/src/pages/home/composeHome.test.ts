import { describe, expect, it } from 'vitest'
import type { ExperienceResponse, WorkProgressDto } from '@/common/types/api'
import { typeDeCollection } from '@/test/fixtures'
import { citedIn, composeHome, rowsByWork, } from './composeHome'
import type { Idee } from '@/common/hooks/useIdees'

const MANGA = typeDeCollection('MANGA', 'Manga')

function work(title: string, patch: Partial<WorkProgressDto> = {}): WorkProgressDto {
  return { entityId: `id-${title}`, entityTypeId: MANGA.id, title, coverImageUrl: null, ownedCount: 1, totalCount: null, lastMovedAt: '2026-01-01T10:00:00Z', ...patch } as WorkProgressDto
}
function lived(title: string, experienceType: string, occurredAt: string, rating: number | null = null): ExperienceResponse {
  return { id: `${title}-${experienceType}-${occurredAt}`, entityId: `id-${title}`, variantId: null, experienceType, occurredAt, rating, comment: null, shared: false }
}
const idea = (title: string, why: string, imageUrl: string | null = 'cover'): Idee => ({ title, why, imageUrl, entityTypeId: MANGA.id, attributes: {} })

describe('composeHome', () => {
  it('drops an idea owned or wished since, whatever the spelling, and one without a cover', () => {
    const home = composeHome({
      types: [MANGA],
      works: [work('Berserk'), work('Pluto', { ownedCount: 0 })],
      experiences: [],
      ideas: [idea('PLUTO', ''), idea('Real', '', null), idea('Vagabond', 'Conseillé par les lecteurs de Berserk')],
    })
    expect(home.recos.map((r) => r.title)).toEqual(['Vagabond'])
    expect(home.recos[0].from.map((w) => w.title)).toEqual(['Berserk'])
  })

  it('shows what one is reading, but not what was finished the day it was started', () => {
    const home = composeHome({
      types: [MANGA],
      works: [work('Berserk', { ownedCount: 5, totalCount: 43 }), work('Monster')],
      experiences: [lived('Berserk', 'IN_PROGRESS', '2026-12-01'), lived('Monster', 'IN_PROGRESS', '2026-12-02'), lived('Monster', 'READ', '2026-12-02', 9)],
      ideas: [],
    })
    expect(home.reading).toMatchObject([{ titre: 'Berserk', sousTitre: '5 sur 43' }])
    expect(home.collection.find((o) => o.titre === 'Monster')?.sousTitre).toBe('1 tome · 9 sur 10')
  })
})

describe('the works a reason names', () => {
  const { mine } = composeHome({ works: [work('Naruto'), work('Naruto Shippuden'), work('Go'), work('L’Atelier des Sorciers')], experiences: [], ideas: [], types: [MANGA] })

  it('takes the longest title, whole words only, in the order of the sentence', () => {
    expect(citedIn('Comme Naruto Shippuden.', mine).map((w) => w.title)).toEqual(['Naruto Shippuden'])
    expect(citedIn('Un jeu gourmand.', mine)).toEqual([])
    expect(citedIn("Si tu aimes L'atelier des sorciers et Naruto, fonce.", mine).map((w) => w.title)).toEqual(['L’Atelier des Sorciers', 'Naruto'])
  })
})

it('makes a row for each work with enough ideas, the best rated first', () => {
  const { recos } = composeHome({
    types: [MANGA],
    works: [work('Berserk'), work('Monster'), work('Nana')],
    experiences: [lived('Monster', 'READ', '2026-12-02', 9)],
    ideas: [idea('A', 'Comme Berserk'), idea('B', 'Comme Berserk'), idea('C', 'Comme Monster'), idea('D', 'Comme Monster'), idea('E', 'Comme Nana')],
  })
  expect(rowsByWork(recos, 2).map((r) => [r.work.title, r.recos.length])).toEqual([['Monster', 2], ['Berserk', 2]])
})
