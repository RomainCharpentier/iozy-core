import type { GeneralBoardDto, Rank } from '@/common/types/tierList'

/** Background color of a rank (see index.css, --color-rank-*) - the LETTER
 * carries the information, the color only reinforces it (see DS v1.1:
 * "a rank stays understandable in grayscale"). */
export function rankColorVar(rank: Rank): string {
  return `var(--color-rank-${rank.toLowerCase()})`
}

/** Ink of the badge - always white in light theme (dark rank backgrounds),
 * always dark in dark theme (lightened rank backgrounds) - see DS v1.1,
 * rankInk. One single set of classes is enough because each theme has its
 * own palette of backgrounds already calibrated for this fixed contrast. */
export const RANK_INK_LIGHT = '#ffffff'
export const RANK_INK_DARK = '#231e19'

/** Ranked/total counters of a general board. */
export function boardCounts(board: GeneralBoardDto | undefined): { ranked: number; total: number } {
  if (!board) return { ranked: 0, total: 0 }
  const ranked = Object.values(board.ranked).reduce((sum, entries) => sum + (entries?.length ?? 0), 0)
  return { ranked, total: ranked + board.unranked.length }
}
