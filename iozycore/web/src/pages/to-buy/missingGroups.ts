import { grouperLignes } from '@/common/lib/groupesAAcheter'
import type { ToBuyLineDto } from '@/common/types/api'

/** How much of a numbered series is owned. */
export interface Progress {
  owned: number
  total: number
}

export interface MissingGroup {
  id: string
  title: string
  /** The group of `raisonDeLaLigne`, which says why each line is there. */
  reason: 'sortis' | 'suite' | 'envies' | 'bientot'
  lines: ToBuyLineDto[]
}

/**
 * "Mes manques" in the order one buys (owner's mockup, 2026-12-29): what just
 * came out, the wishes, the series past their half, the other series, then
 * what comes later. The groups that share a row come together.
 */
export function missingGroups(lines: ToBuyLineDto[], today: string, progressOf: (line: ToBuyLineDto) => Progress | null): MissingGroup[][] {
  const { sortis, suite, envies, bientot } = grouperLignes(lines, today)
  const almost = (line: ToBuyLineDto) => {
    const progress = progressOf(line)
    return progress !== null && progress.owned * 2 >= progress.total
  }
  const rows: MissingGroup[][] = [
    [{ id: 'just-out', title: 'Vient de sortir', reason: 'sortis', lines: sortis }],
    [
      { id: 'wishes', title: 'Tes envies', reason: 'envies', lines: envies },
      { id: 'almost', title: 'Bientôt complètes', reason: 'suite', lines: suite.filter(almost) },
    ],
    [{ id: 'to-continue', title: 'À continuer', reason: 'suite', lines: suite.filter((line) => !almost(line)) }],
    [{ id: 'upcoming', title: 'À paraître', reason: 'bientot', lines: bientot }],
  ]
  return rows.map((row) => row.filter((group) => group.lines.length > 0)).filter((row) => row.length > 0)
}
