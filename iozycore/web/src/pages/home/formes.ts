import { declaredAspectClassName } from '@/common/lib/entityTypeVisuals'
import type { EntityTypeDto } from '@/common/types/api'

export type AspectDe = (entityTypeId: string | null) => string

/** The cover shape of each type, by id: portrait by default. */
export function aspectDe(types: EntityTypeDto[]): AspectDe {
  const parId = new Map(types.map((t) => [t.id, declaredAspectClassName(t)]))
  return (id) => (id ? parId.get(id) : null) ?? 'aspect-[2/3]'
}

/** The width of a cover for a height of one, read from its shape ("aspect-[2/3]"). */
export function ratioOf(aspect: string): number {
  const [, width, height] = /(\d+)\/(\d+)/.exec(aspect) ?? [null, 1, 1]
  return Number(width) / Number(height)
}

/**
 * Cuts covers into rows of about the same height once each row fills the width.
 *
 * @param wall the height of the whole wall, for a width of one: more covers make smaller rows, not a longer wall
 * @param row  the height of one row, for a width of one: few covers do not become giant
 */
export function rowsOf<T>(items: T[], ratio: (item: T) => number, wall: number, row = Infinity): T[][] {
  const total = items.reduce((sum, item) => sum + ratio(item), 0)
  const count = Math.max(1, Math.round(Math.min(Math.sqrt(total * wall), total * row)))
  const rows: T[][] = Array.from({ length: count }, () => [])
  let before = 0
  for (const item of items) {
    const middle = before + ratio(item) / 2
    rows[Math.min(count - 1, Math.floor((middle / total) * count))].push(item)
    before += ratio(item)
  }
  return rows.filter((r) => r.length > 0)
}

/** The year to look back on: from December, the one that ends; until mid-January, the one that just ended. */
export function yearToReview(now: Date): number | null {
  if (now.getMonth() === 11) return now.getFullYear()
  return now.getMonth() === 0 && now.getDate() <= 15 ? now.getFullYear() - 1 : null
}
