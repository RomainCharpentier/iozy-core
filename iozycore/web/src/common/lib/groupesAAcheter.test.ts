import { describe, expect, it } from 'vitest'
import type { ToBuyLineDto } from '@/common/types/api'
import { grouperLignes, raisonDeLaLigne } from './groupesAAcheter'

const AUJOURDHUI = '2026-12-03'

function ligne(kind: ToBuyLineDto['kind'], dates: (string | null)[]): ToBuyLineDto {
  return {
    entityId: 'e',
    entityTypeId: 't',
    title: 'Dandadan',
    coverImageUrl: null,
    kind,
    collectorStatus: 'ONGOING',
    releaseDate: null,
    releasePrecision: null,
    elements: dates.map((d, i) => ({ key: `volume-${i + 5}`, label: `Tome ${i + 5}`, number: i + 5, coverImageUrl: null, state: 'MISSING', releaseDate: d })),
  }
}

describe('the groups of "À acheter"', () => {
  it('puts a volume out in the last three months in "sortis", an older gap in "suite"', () => {
    const recent = ligne('COMPLETE', ['2026-11-27', null])
    const ancien = ligne('COMPLETE', ['2025-01-10'])
    const sansDate = ligne('COMPLETE', [null])
    const g = grouperLignes([recent, ancien, sansDate], AUJOURDHUI)
    expect(g.sortis).toEqual([recent])
    expect(g.suite).toEqual([ancien, sansDate])
  })

  it('keeps a release to come in "bientot" until its day', () => {
    const demain = ligne('UPCOMING', ['2026-12-04'])
    const aujourdhui = ligne('UPCOMING', ['2026-12-03'])
    const g = grouperLignes([demain, aujourdhui], AUJOURDHUI)
    expect(g.bientot).toEqual([demain])
    expect(g.sortis).toEqual([aujourdhui])
  })

  it('says when it came out and how many follow', () => {
    expect(raisonDeLaLigne(ligne('COMPLETE', ['2026-11-27', null, null]), 'sortis', AUJOURDHUI)).toBe('sorti le 27 novembre · et 2 autres ensuite')
  })

  it('says in how many days a release comes', () => {
    expect(raisonDeLaLigne(ligne('UPCOMING', ['2026-12-09']), 'bientot', AUJOURDHUI)).toBe('sort le 9 décembre · dans 6 jours')
    expect(raisonDeLaLigne(ligne('UPCOMING', ['2026-12-04']), 'bientot', AUJOURDHUI)).toBe('sort le 4 décembre · demain')
  })

  it('says the last one missing when nothing follows', () => {
    expect(raisonDeLaLigne(ligne('COMPLETE', [null]), 'suite', AUJOURDHUI)).toBe('le dernier qui te manque')
  })
})
