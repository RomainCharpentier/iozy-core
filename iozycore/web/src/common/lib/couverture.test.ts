import { describe, expect, it } from 'vitest'
import { estBienCouvert, ligneCouverture, phraseCouverture } from './couverture'

describe('what a number covers (A-28)', () => {
  it('is large from 80 % of objects with a price, not below', () => {
    expect(estBienCouvert(80, 100)).toBe(true)
    expect(estBienCouvert(79, 100)).toBe(false)
    expect(estBienCouvert(0, 0)).toBe(false)
  })

  it('names one object in the singular', () => {
    expect(ligneCouverture(1, 1)).toBe('Prix connu pour ton objet')
    expect(ligneCouverture(1, 2)).toBe('Prix connu pour 1 objet sur 2')
    expect(phraseCouverture(7.2, 1, 9)).toMatch(/^Le prix neuf n’est connu que pour 1 de tes 9 objets\u00a0: 7,20\s€ pour celui-là\.$/)
  })
})
