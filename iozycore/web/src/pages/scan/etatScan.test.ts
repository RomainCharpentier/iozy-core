import { describe, expect, it } from 'vitest'
import { etatScan } from './etatScan'
import type { WorkDto, WorkElementDto } from '@/common/types/api'

function tome(number: number, patch: Partial<WorkElementDto>): WorkElementDto {
  return {
    key: `volume-${number}`, label: `Tome ${number}`, number, coverImageUrl: null, state: 'MISSING', releaseDate: null,
    variantId: null, ownershipId: null, countedAsMissing: false, optional: false, linkedEntityId: null, ...patch,
  }
}

const oeuvre = {
  elements: [tome(1, { state: 'OWNED' }), tome(2, { countedAsMissing: true }), tome(3, { state: 'WANTED' }), tome(4, {})],
} as WorkDto

describe('etatScan', () => {
  it('says where the scanned volume stands', () => {
    expect(etatScan(oeuvre, 1)).toBe('A_TOI')
    expect(etatScan(oeuvre, 2)).toBe('DANS_TA_LISTE')
    expect(etatScan(oeuvre, 3)).toBe('DANS_TA_LISTE')
    // Missing from a paused series: not in the list.
    expect(etatScan(oeuvre, 4)).toBe('PAS_CHEZ_TOI')
  })

  it('reads an unknown work or volume as not here', () => {
    expect(etatScan(null, 1)).toBe('PAS_CHEZ_TOI')
    expect(etatScan(oeuvre, 9)).toBe('PAS_CHEZ_TOI')
  })
})
