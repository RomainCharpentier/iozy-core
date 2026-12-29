import type { Rank } from '@/common/types/tierList'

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
