import { useTheme } from '@/common/lib/theme'
import { RANK_INK_DARK, RANK_INK_LIGHT, rankColorVar } from '@/common/lib/tierListVisuals'
import type { Rank } from '@/common/types/tierList'

const SIZE_CLASSES = {
  compact: 'h-[26px] w-[26px] rounded-lg text-xs',
  default: 'h-10 w-10 rounded-xl text-base sm:h-11 sm:w-11',
  picker: 'h-[52px] w-[52px] rounded-2xl text-xl',
  barre: 'h-11 w-11 rounded-full text-base',
  rangee: 'h-full w-full text-3xl lg:text-5xl',
} as const

/** Rank pill - see DS v1.1 §9 "Tier components": the LETTER carries
 * the info, the color only reinforces it. Sizes: compact = a list,
 * default = detail page, picker = rank picker, barre = rank bar, rangee = the
 * label of a board row. */
export function TierBadge({
  rank,
  size = 'default',
  className = '',
}: {
  rank: Rank
  size?: keyof typeof SIZE_CLASSES
  className?: string
}) {
  const { theme } = useTheme()
  return (
    <span
      className={`flex shrink-0 items-center justify-center font-display font-bold ${SIZE_CLASSES[size]} ${className}`}
      style={{ background: rankColorVar(rank), color: theme === 'dark' ? RANK_INK_DARK : RANK_INK_LIGHT }}
    >
      {rank}
    </span>
  )
}
