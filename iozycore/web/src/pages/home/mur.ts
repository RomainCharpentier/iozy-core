import { colorVarFor, UNIVERSE_PALETTE } from '@/common/lib/entityTypeVisuals'
import type { ActivityTileDto } from '@/common/types/share'

/** The wall is 8 tiles wide on a desktop and 4 on a phone. */
const ROW = 8
const PHONE_ROW = 4
const MAX_PLACES = ROW * 4

export interface PlacedTile {
  tile: ActivityTileDto
  /** Two by two: a finished work, when the rows around it can be filled. */
  big: boolean
}

/**
 * The newest tiles, four rows at most, without a hole on a desktop nor on a
 * phone. A big tile needs neighbours on its two rows: the oldest finished works
 * go back to a small one until the wall is full. Fewer than one row of tiles
 * stays one line.
 */
export function layWall(tiles: ActivityTileDto[]): PlacedTile[] {
  const finished = tiles.filter((tile) => tile.kind === 'FINISHED')
  for (let bigs = finished.length; bigs >= 0; bigs--) {
    const placed = tiles.map((tile) => ({ tile, big: finished.indexOf(tile) >= 0 && finished.indexOf(tile) < bigs }))
    while (placesOf(placed) > MAX_PLACES) placed.pop()
    // Never more than the tail of one row is dropped for the sake of a big tile.
    for (let n = placed.length; n > Math.max(0, placed.length - ROW); n--) {
      const kept = placed.slice(0, n)
      if (isFull(kept, ROW) && isFull(kept, PHONE_ROW)) return kept
    }
  }
  return tiles.map((tile) => ({ tile, big: false }))
}

function placesOf(placed: PlacedTile[]): number {
  return placed.reduce((sum, { big }) => sum + (big ? 4 : 1), 0)
}

/** Whether `grid-auto-flow: dense` leaves no hole: each tile takes the first place it fits in. */
export function isFull(placed: PlacedTile[], columns: number): boolean {
  if (placesOf(placed) % columns !== 0) return false
  const taken = new Set<number>()
  for (const { big } of placed) {
    const cells = big ? [0, 1, columns, columns + 1] : [0]
    let at = 0
    while ((big && at % columns === columns - 1) || cells.some((cell) => taken.has(at + cell))) at++
    cells.forEach((cell) => taken.add(at + cell))
  }
  return Math.max(...taken) === taken.size - 1
}

/** One colour per friend on the wall, so that a face without a photo is told apart. The account keeps the accent. */
export function friendColors(tiles: ActivityTileDto[]): Map<string, string> {
  const pseudos = [...new Set(tiles.filter((tile) => !tile.mine).map((tile) => tile.who.pseudo))].sort()
  return new Map(pseudos.map((pseudo, i) => [pseudo, colorVarFor(UNIVERSE_PALETTE[i % UNIVERSE_PALETTE.length].key)]))
}
