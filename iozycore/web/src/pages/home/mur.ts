import { colorVarFor, UNIVERSE_PALETTE } from '@/common/lib/entityTypeVisuals'
import type { ActivityTileDto } from '@/common/types/share'

/** A wall is 8 tiles wide on a desktop and 4 on a phone. */
const ROW = 8
const PHONE_ROW = 4
const MAX_PLACES = ROW * 2
/** Beyond, the wall is a handful of posters and no longer says who did what. */
const MAX_BIG = 2

export interface PlacedTile {
  tile: ActivityTileDto
  /** Two by two: a work with a comment, or a finished one, when the rows around it can be filled. */
  big: boolean
}

/**
 * The newest tiles, two rows at most on a desktop, without a hole on a desktop nor on a
 * phone. A comment needs the room, so it comes first for a big tile, then the
 * finished works, the newest of each. A big tile needs neighbours on its two
 * rows: the last ones go back to a small one until the wall is full. Fewer
 * than one row of tiles stays one line.
 */
export function layWall(tiles: ActivityTileDto[]): PlacedTile[] {
  const worthy = [...tiles.filter((tile) => tile.comment), ...tiles.filter((tile) => !tile.comment && tile.kind === 'FINISHED')].slice(0, MAX_BIG)
  const commented = (placed: PlacedTile[] | null) => placed?.filter(({ tile }) => tile.comment).length ?? 0
  const small = lay(tiles, [])
  for (let bigs = worthy.length; bigs > 0; bigs--) {
    const placed = lay(tiles, worthy.slice(0, bigs))
    // A big tile pushes the oldest ones out: never a comment.
    if (placed && commented(placed) >= commented(small)) return placed
  }
  return small ?? tiles.map((tile) => ({ tile, big: false }))
}

/** The wall with these big tiles, or nothing when its rows cannot be filled. */
function lay(tiles: ActivityTileDto[], bigs: ActivityTileDto[]): PlacedTile[] | null {
  // The big ones open the wall: after a full row of small tiles, two rows have no room left for one.
  const placed = [...bigs.map((tile) => ({ tile, big: true })), ...tiles.filter((tile) => !bigs.includes(tile)).map((tile) => ({ tile, big: false }))]
  while (placesOf(placed) > MAX_PLACES) placed.pop()
  // Never more than the tail of one row is dropped for the sake of a big tile.
  for (let n = placed.length; n > Math.max(0, placed.length - ROW); n--) {
    const kept = placed.slice(0, n)
    if (isFull(kept, ROW) && isFull(kept, PHONE_ROW)) return kept
  }
  return null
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

/** One colour per friend on the wall, so that a face without a photo is told apart. */
export function friendColors(tiles: ActivityTileDto[]): Map<string, string> {
  const pseudos = [...new Set(tiles.filter((tile) => !tile.mine).map((tile) => tile.who.pseudo))].sort()
  return new Map(pseudos.map((pseudo, i) => [pseudo, colorVarFor(UNIVERSE_PALETTE[i % UNIVERSE_PALETTE.length].key)]))
}
