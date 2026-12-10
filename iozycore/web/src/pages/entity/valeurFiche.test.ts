/**
 * <b>The prices on the page of a work.</b>
 *
 * <p>What breaks silently: a price nobody knows written as "0,00 €", a total
 * that leaves out items without a price and reads as complete, the price of
 * another edition than the one shown.
 */
import { describe, expect, it } from 'vitest'
import { faitsDeValeur } from './valeurFiche'

// formaterEuros writes a narrow no-break space before "€": compare with plain spaces.
const texte = (v: unknown) => String(v).replace(/\s/g, ' ')

const kana = { group: 'Kana', newPrice: 6.9, usedPrice: 2.5, ownedCount: 3 }

describe('the prices on the page of a work', () => {
  it('shows what the owned volumes are worth and the two prices of one volume', () => {
    expect(faitsDeValeur([kana], 'Kana').map((f) => [f.libelle, texte(f.valeur)])).toEqual([
      ['Ce que tu as vaut', '20,70 € neuf · ≈ 7,50 € occasion'],
      ['Prix d’un tome', '6,90 € neuf · ≈ 2,50 € occasion'],
    ])
  })

  it('says a price is unknown instead of writing zero', () => {
    const faits = faitsDeValeur([{ ...kana, usedPrice: null }], 'Kana')
    expect(texte(faits[1].valeur)).toBe('6,90 € neuf · occasion inconnue')
    expect(faits.map((f) => String(f.valeur)).join()).not.toMatch(/0,00/)
  })

  it('marks a total that leaves out volumes without a price', () => {
    const faits = faitsDeValeur([kana, { group: 'Perfect', newPrice: null, usedPrice: null, ownedCount: 2 }], 'Perfect')
    expect(texte(faits[0].valeur)).toBe('≈ 20,70 € neuf · ≈ 7,50 € occasion')
    // The price of one volume is the one of the edition shown.
    expect(texte(faits[1].valeur)).toBe('neuf inconnu · occasion inconnue')
  })

  it('shows only the price of one volume when none is owned, and nothing without a price', () => {
    expect(faitsDeValeur([{ ...kana, ownedCount: 0 }], null).map((f) => f.libelle)).toEqual(['Prix d’un tome'])
    expect(faitsDeValeur([], 'Kana')).toEqual([])
  })
})
