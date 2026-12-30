/**
 * <b>The entity page reads a work the same way for every type.</b>
 *
 * The gesture on a missing element follows what the data allows, never a type
 * code; a paused work says it counts nothing; a total says where it comes from.
 */
import { describe, expect, it } from 'vitest'
import type { WorkDto, WorkElementDto } from '@/common/types/api'
import { edition, possession } from '@/test/fixtures'
import {
  copiesARetirer,
  editionLabel,
  editionOnDisplay,
  estObjetUnique,
  gesteJeLAi,
  questionUtile,
  phraseDesManques,
  phraseProchaineSortie,
  provenanceDuTotal,
} from './elementsOeuvre'

function element(options: Partial<WorkElementDto> & { key: string }): WorkElementDto {
  return {
    label: options.key,
    number: null,
    coverImageUrl: null,
    state: 'MISSING',
    releaseDate: null,
    variantId: null,
    ownershipId: null,
    countedAsMissing: true,
    optional: false,
    linkedEntityId: null,
    ...options,
  }
}

function oeuvre(options: Partial<WorkDto> = {}): WorkDto {
  return {
    entityId: 'e',
    entityTypeId: 't',
    title: 'Frieren',
    coverImageUrl: null,
    collectorStatus: 'ONGOING',
    ownedCount: 10,
    totalCount: 14,
    missingCount: 4,
    totalKnown: true,
    elements: [],
    nextRelease: null,
    lastMovedAt: null,
    collectorStatusChosen: true,
    elementsSource: null,
    editions: [],
    edition: null,
    toCheck: false,
    ...options,
  }
}

describe('the gesture on an element not owned', () => {
  it('owns through the lot 211 route a catalog variant or an element its source brings, whatever its type', () => {
    expect(gesteJeLAi(element({ key: 'variant-1', number: 3, variantId: 'v1' }), false)).toBe('element')
    expect(gesteJeLAi(element({ key: 'bgg-42', optional: true }), false)).toBe('element')
  })

  it('owns through the source only what is missing, never what is wanted or still to come', () => {
    expect(gesteJeLAi(element({ key: 'variant-1', variantId: 'v1', state: 'WANTED' }), false)).toBe('element')
    expect(gesteJeLAi(element({ key: 'variant-1', variantId: 'v1', state: 'UPCOMING' }), false)).not.toBe('element')
  })

  it('adds the work itself whole', () => {
    expect(gesteJeLAi(element({ key: 'work' }), false)).toBe('oeuvre')
  })

  it('adds a volume by its number when the work is counted in editions', () => {
    expect(gesteJeLAi(element({ key: 'volume-2', number: 2 }), true)).toBe('numero')
  })

  it('offers nothing when no path can own it: a numbered variant of a work without editions', () => {
    expect(gesteJeLAi(element({ key: 'variant-2', number: 2 }), false)).toBeNull()
  })

  it('offers no "je l\'ai" on what is owned', () => {
    expect(gesteJeLAi(element({ key: 'volume-1', number: 1, state: 'OWNED', variantId: 'v1' }), true)).toBeNull()
  })
})

describe('the line under the count', () => {
  it('says how many are missing', () => {
    expect(phraseDesManques(oeuvre())).toBe('Il t’en manque 4')
  })

  it('says "at least" when the total is unknown: the series may go on after the last volume owned', () => {
    expect(phraseDesManques(oeuvre({ totalCount: null, totalKnown: false, missingCount: 44 }))).toBe('Il t’en manque au moins 44')
  })

  it('says the same whatever the status: the chosen answer says it, not the text', () => {
    // Four gaps drawn; the server counts none once paused or stopped.
    const trous = [1, 2, 3, 4].map((n) => element({ key: `volume-${n}`, number: n, state: n === 2 ? 'WANTED' : 'MISSING' }))
    const enCours = phraseDesManques(oeuvre({ elements: trous }))
    expect(enCours).toBe('Il t’en manque 4')
    expect(phraseDesManques(oeuvre({ elements: trous, collectorStatus: 'PAUSED', missingCount: 0 }))).toBe(enCours)
    expect(
      phraseDesManques(oeuvre({ elements: trous, collectorStatus: 'DROPPED', collectorStatusChosen: false, missingCount: 0 })),
    ).toBe(enCours)
    // A volume set aside with "Pas ce tome" stays out of the count once paused.
    expect(phraseDesManques(oeuvre({ elements: trous, collectorStatus: 'PAUSED', missingCount: 0 }), new Set(['volume-3']))).toBe(
      'Il t’en manque 3',
    )
  })

  it('says complete only when the total is known and reached', () => {
    expect(phraseDesManques(oeuvre({ ownedCount: 14, missingCount: 0 }))).toBe('Complet')
    expect(phraseDesManques(oeuvre({ totalCount: null, totalKnown: false, missingCount: 0 }))).toBe('')
  })
})

describe('the shape of the page follows the object (A-20)', () => {
  const tome = (n: number, state: WorkElementDto['state'] = 'OWNED') => element({ key: `volume-${n}`, number: n, state })
  const oneShot = oeuvre({ ownedCount: 1, totalCount: 1, missingCount: 0, elements: [tome(1)] })

  it('reads a finished series of one volume as a single object', () => {
    expect(estObjetUnique(oneShot, true)).toBe(true)
  })

  it('keeps the count of a series that may go on, or that has more volumes', () => {
    expect(estObjetUnique(oneShot, false)).toBe(false)
    expect(estObjetUnique({ ...oneShot, totalCount: null, totalKnown: false }, true)).toBe(false)
    expect(estObjetUnique({ ...oneShot, totalCount: 2, elements: [tome(1), tome(2, 'MISSING')] }, true)).toBe(false)
  })

  it('asks "Je complète cette série ?" on a series with gaps, never on a game nor a single object', () => {
    const serie = oeuvre({ elements: [tome(1), tome(2, 'MISSING')] })
    expect(questionUtile(serie, true)).toBe(true)
    const source = { provider: 'BGG', fallback: false, note: null, groupName: null, scope: null }
    expect(questionUtile({ ...serie, elementsSource: source }, false)).toBe(false)
    expect(questionUtile({ ...serie, elementsSource: source, collectorStatus: 'PAUSED', collectorStatusChosen: false }, false)).toBe(false)
    expect(questionUtile({ ...serie, elementsSource: source, collectorStatus: 'PAUSED', collectorStatusChosen: true }, false)).toBe(true)
    expect(questionUtile({ ...oneShot, elements: [tome(1, 'MISSING')] }, true)).toBe(false)
  })
})

describe('the next release', () => {
  it('names the element, the day and the price', () => {
    expect(
      phraseProchaineSortie({ date: '2026-12-04', precision: 'DAY', label: 'Tome 15', volumeNumber: 15, price: 7.95 }),
    ).toMatch(/^Tome 15 · vendredi 4 décembre · 7,95\s€$/)
  })

  it('says only the month when only the month is known, and the work itself without a label', () => {
    expect(phraseProchaineSortie({ date: '2026-12', precision: 'MONTH', label: '', volumeNumber: null, price: null })).toBe(
      'Sort en décembre 2026',
    )
  })
})

describe('the total of the counted edition', () => {
  it('is the one the server read, even with no volume in the catalogue yet', () => {
    const kana = edition({ nom: 'Kana', possedes: [1], total: 10 })
    const perfect = edition({ nom: 'Perfect', possedes: [1, 2, 3], total: 5 })
    expect(editionOnDisplay([kana, perfect], oeuvre({ edition: 'Perfect' }))).toBe(perfect)
    expect(editionOnDisplay([kana], oeuvre({ edition: 'Édition Prestige' }))).toMatchObject({ editionName: 'Édition Prestige', ownedVolumeNumbers: [], totalVolumes: null })
    expect(editionOnDisplay([], oeuvre())).toBeUndefined()
  })

  it('has a short name', () => {
    expect(['Édition Prestige', 'Glénat', 'Black Édition', ''].map(editionLabel)).toEqual(['Prestige', 'Glénat', 'Black Édition', 'Non précisée'])
  })

  it('says where a known total comes from, and nothing for an unknown one', () => {
    expect(provenanceDuTotal({ ...edition({ possedes: [], total: 12 }), totalSource: 'MANUAL' })).toBe('selon toi')
    expect(provenanceDuTotal({ ...edition({ possedes: [], total: 12 }), totalSource: 'PROVIDER' })).toBe(
      'selon la BnF et Google Books',
    )
    expect(provenanceDuTotal({ ...edition({ possedes: [], total: null }), totalSource: 'MANUAL' })).toBeNull()
  })
})

describe('the copies a removal deletes', () => {
  it('removes every copy of a whole work, a game owned on two consoles', () => {
    const copies = [
      { ...possession({ entityId: 'e', console: 'Console A' }), id: 'a' },
      { ...possession({ entityId: 'e', console: 'Console B' }), id: 'b' },
      possession({ entityId: 'e', variantId: 'v1' }),
      { ...possession({ entityId: 'e', statut: 'SOLD' }), id: 'c' },
    ]
    const oeuvreEntiere = element({ key: 'work', state: 'OWNED', ownershipId: 'a' })
    expect(copiesARetirer(oeuvreEntiere, copies).map((c) => c.id)).toEqual(['a', 'b'])
  })

  it('finds nothing to remove here for a copy that lives on another entity', () => {
    const derive = element({ key: 'expansion-1', state: 'OWNED', ownershipId: 'ailleurs' })
    expect(copiesARetirer(derive, [possession({ entityId: 'e' })])).toEqual([])
  })
})
