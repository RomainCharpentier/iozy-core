/**
 * <b>Where the popup of a volume goes.</b> What breaks silently: a popup cut
 * by the edge of the screen, or one that does not grow out of its volume.
 */
import { describe, expect, it } from 'vitest'
import { placer } from './placerPopup'

const ecran = { w: 1280, h: 800 }
const tuile = (left: number, top: number) => ({ left, top, right: left + 100, bottom: top + 150, width: 100, height: 150 }) as DOMRect

describe('the place of the popup of a volume', () => {
  it('goes to the right of the volume, grown out of its centre', () => {
    expect(placer(tuile(100, 300), 380, 400, ecran)).toEqual({ left: 212, top: 175, origine: '-62px 200px' })
  })

  it('goes to the left when the right has no room', () => {
    expect(placer(tuile(1100, 300), 380, 400, ecran).left).toBe(1100 - 12 - 380)
  })

  it('goes under the volume on a narrow screen, inside the screen', () => {
    const place = placer(tuile(10, 100), 366, 400, { w: 390, h: 844 })
    expect(place.top).toBe(262)
    expect(place.left).toBe(12)
  })

  it('stays inside the screen at the bottom', () => {
    expect(placer(tuile(100, 700), 380, 400, ecran).top).toBe(800 - 12 - 400)
  })

  it('is centred when the volume is not on screen', () => {
    expect(placer(null, 380, 400, ecran)).toEqual({ left: 450, top: 200, origine: 'center' })
  })
})
