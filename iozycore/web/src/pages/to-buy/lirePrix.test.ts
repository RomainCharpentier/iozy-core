import { describe, expect, it } from 'vitest'
import { lirePrix } from './lirePrix'

describe('lirePrix', () => {
  it('reads a French price, and an empty field as no price', () => {
    expect(lirePrix('7,20')).toBe(7.2)
    expect(lirePrix(' 1 299,999 ')).toBe(1300)
    expect(lirePrix('')).toBeNull()
  })

  it('refuses what is not a price', () => {
    expect(lirePrix('-1')).toBeNaN()
    expect(lirePrix('beaucoup')).toBeNaN()
    expect(lirePrix('100001')).toBeNaN()
  })
})
