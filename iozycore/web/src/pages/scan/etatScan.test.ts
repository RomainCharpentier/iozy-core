import { describe, expect, it } from 'vitest'
import { etatScan } from './etatScan'
import { edition } from '@/test/fixtures'
import type { VariantDto, WorkDto, WorkElementDto } from '@/common/types/api'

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

  it('says nothing of another edition than the scanned one', () => {
    const kana = { ...edition({ nom: 'Kana', possedes: [1], total: 10 }), sourceEditions: ['Kana', ''] }
    const editions = [kana, edition({ nom: 'Hokage', possedes: [9], total: 10 })]
    const enKana = { elements: [tome(1, { state: 'OWNED', variantId: 'k1' }), tome(2, { countedAsMissing: true }), tome(3, { state: 'WANTED', variantId: 'k3' })] } as WorkDto
    const variant = (id: string, volumeNumber: number, nom?: string) => ({ id, label: '', attributes: { volumeNumber, edition: nom } }) as unknown as VariantDto
    const tomes = [variant('k1', 1, 'Kana'), variant('k3', 3), variant('h1', 1, 'Hokage'), variant('h9', 9, 'Hokage')]
    const lire = (n: number, nom: string, voulus: string[] = []) => etatScan(enKana, n, nom, editions, tomes, new Set(voulus))
    expect(lire(9, 'hokage')).toBe('A_TOI')
    expect(lire(1, 'Hokage')).toBe('PAS_CHEZ_TOI')
    expect(lire(1, 'Kana')).toBe('A_TOI')
    // Volume 3 is wished in the edition the page counts, not in the scanned one.
    expect(lire(3, 'Hokage', ['k3'])).toBe('PAS_CHEZ_TOI')
    // Nor is the gap of volume 2.
    expect(lire(2, 'Hokage')).toBe('PAS_CHEZ_TOI')
    expect(lire(1, 'Hokage', ['h1'])).toBe('DANS_TA_LISTE')
    // In the edition the page counts, a wish without an edition name is a wish too.
    expect(lire(3, 'Kana', ['k3'])).toBe('DANS_TA_LISTE')
    // A box set without a number says nothing of the edition the page counts.
    const avecCoffret = { elements: [...enKana.elements, tome(0, { key: 'coffret', number: null, state: 'OWNED', variantId: 'c' })] } as WorkDto
    const seulKana = [{ ...kana, sourceEditions: ['Kana'] }, editions[1]]
    const coffret = { id: 'c', label: 'Coffret', attributes: {} } as unknown as VariantDto
    expect(etatScan(avecCoffret, 2, 'Kana', seulKana, [tomes[0], coffret])).toBe('DANS_TA_LISTE')
    // An edition the work does not have: the name of a provider, not a second set of volumes.
    expect(lire(1, 'Kana Eds')).toBe('A_TOI')
  })

  it('reads an unknown work or volume as not here', () => {
    expect(etatScan(null, 1)).toBe('PAS_CHEZ_TOI')
    expect(etatScan(oeuvre, 9)).toBe('PAS_CHEZ_TOI')
  })
})
