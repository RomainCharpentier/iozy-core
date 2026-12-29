/**
 * <b>What moved last: since when is this object here?</b>
 *
 * Two columns of two tables - the acquisition date of an ownership, the
 * date of a wish - answer a single screen question. Three rules come
 * out of it, and none is visible when it breaks: the list is just
 * in the wrong order.
 * <ul>
 *   <li>an ownership wins over a wish for the same object: <b>having
 *       comes after wanting</b>;</li>
 *   <li>a work goes up to the arrival of its <b>most recent</b> volume - otherwise
 *       a series started two years ago would stay at the bottom whatever is
 *       added to it;</li>
 *   <li>a sold ownership is not an arrival.</li>
 * </ul>
 */
import { describe, expect, it } from 'vitest'
import { couvertureDuMoment, indexerVenues } from './venues'
import { oeuvre, possession, tome } from '@/test/fixtures'
import type { WishlistEntryResponse } from '@/common/types/api'

function envie(entityId: string, variantId: string | null, addedAt: string): WishlistEntryResponse {
  return { id: `envie-${variantId ?? entityId}`, entityId, variantId, addedAt }
}

describe('indexerVenues', () => {
  it('indexes an ownership per volume, and a work ownership per work', () => {
    const venues = indexerVenues(
      [
        possession({ entityId: 'berserk', variantId: 'tome-1', acquiseLe: '2026-03-01' }),
        possession({ entityId: 'hades', acquiseLe: '2026-04-01' }),
      ],
      [],
    )

    expect(venues.parTome.get('tome-1')).toBe('2026-03-01')
    expect(venues.parOeuvre.get('hades')).toBe('2026-04-01')
  })

  it('two copies of one object: the latest counts, whatever the order received', () => {
    const copies = [
      possession({ entityId: 'hades', acquiseLe: '2026-04-01' }),
      possession({ entityId: 'hades', acquiseLe: '2024-04-01' }),
    ]
    expect(indexerVenues(copies, []).parOeuvre.get('hades')).toBe('2026-04-01')
    expect(indexerVenues(copies.reverse(), []).parOeuvre.get('hades')).toBe('2026-04-01')
  })

  it('the ownership wins over the wish for the same object', () => {
    const venues = indexerVenues(
      [possession({ entityId: 'berserk', variantId: 'tome-1', acquiseLe: '2026-03-01' })],
      [envie('berserk', 'tome-1', '2025-01-01')],
    )

    expect(venues.parTome.get('tome-1')).toBe('2026-03-01')
  })

  it('keeps the wish date for an object that is only wished', () => {
    const venues = indexerVenues([], [envie('berserk', 'tome-9', '2026-05-02')])

    expect(venues.parTome.get('tome-9')).toBe('2026-05-02')
  })

  it('does not count a sold ownership as an arrival', () => {
    const venues = indexerVenues(
      [possession({ entityId: 'berserk', variantId: 'tome-1', statut: 'SOLD', acquiseLe: '2026-03-01' })],
      [],
    )

    expect(venues.parTome.has('tome-1')).toBe(false)
  })
})

describe('couvertureDuMoment', () => {
  const vinland = oeuvre({ titre: 'Vinland Saga', tomes: [tome(1), tome(4)], jaquette: 'https://covers.example/vinland.jpg' })
  const sansJaquette = oeuvre({ titre: 'Zelda', tomes: [tome(2)] })
  const frieren = oeuvre({ titre: 'Frieren', tomes: [tome(3)], jaquette: 'https://covers.example/frieren.jpg' })
  const venue = (oeuvreId: string, numero: number, jour: string) => possession({ entityId: oeuvreId, variantId: `tome-${numero}`, acquiseLe: jour })

  it('wears the cover of the work that moved last: an old series with a new volume', () => {
    const venues = indexerVenues([venue(vinland.id, 1, '2024-01-01'), venue(vinland.id, 4, '2026-11-02'), venue(frieren.id, 3, '2026-11-01')], [])

    expect(couvertureDuMoment([frieren, vinland], venues)).toBe('https://covers.example/vinland.jpg')
  })

  it('takes the first by title among the works of one day, whatever the order received', () => {
    const venues = indexerVenues([venue(vinland.id, 1, '2026-11-01'), venue(frieren.id, 3, '2026-11-01')], [])

    expect(couvertureDuMoment([vinland, frieren], venues)).toBe('https://covers.example/frieren.jpg')
    expect(couvertureDuMoment([frieren, vinland], venues)).toBe('https://covers.example/frieren.jpg')
  })

  it('passes over a work without a cover, to the next one that has one', () => {
    const venues = indexerVenues([venue(vinland.id, 1, '2026-01-01'), venue(sansJaquette.id, 2, '2026-11-01')], [])

    expect(couvertureDuMoment([vinland, sansJaquette], venues)).toBe('https://covers.example/vinland.jpg')
  })

  it('never wears the cover of a catalogue work that is not in the collection', () => {
    expect(couvertureDuMoment([vinland, frieren], indexerVenues([], []))).toBeNull()
  })
})
