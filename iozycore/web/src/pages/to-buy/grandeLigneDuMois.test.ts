import { describe, expect, it } from 'vitest'
import { grandeLigneDuMois } from './grandeLigneDuMois'

const mois = (spent: number, pricedCount: number, unpricedCount: number) => ({ spent, pricedCount, unpricedCount })

describe('the large slot of the month (A-28)', () => {
  it('holds a word, never a zero, when nothing was bought', () => {
    expect(grandeLigneDuMois(mois(0, 0, 0))).toEqual({ genre: 'mot', texte: 'Rien encore.' })
  })

  it('holds a word when purchases have no price', () => {
    expect(grandeLigneDuMois(mois(0, 0, 3))).toEqual({ genre: 'mot', texte: 'Sans prix.' })
  })

  it('holds a word when the purchases cost nothing', () => {
    expect(grandeLigneDuMois(mois(0, 2, 0))).toEqual({ genre: 'mot', texte: 'Rien dépensé.' })
  })

  it('shows the full amount when 80 % of purchases or more have a price', () => {
    expect(grandeLigneDuMois(mois(42.3, 4, 1))).toMatchObject({ genre: 'montant', complet: true, texte: expect.stringMatching(/^42,30\s€$/) })
  })

  it('shows a smaller estimate when too many purchases have no price', () => {
    expect(grandeLigneDuMois(mois(12, 1, 3))).toMatchObject({ genre: 'montant', complet: false, texte: expect.stringMatching(/^≈ 12,00\s€$/) })
  })
})
