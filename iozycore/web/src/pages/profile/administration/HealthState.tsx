import { CircleCheck, CircleMinus, CircleX, TriangleAlert } from 'lucide-react'
import type { HealthLevel } from './health'

const STATES = {
  good: { icon: CircleCheck, word: 'Bien', colour: 'text-ok' },
  watch: { icon: TriangleAlert, word: 'À surveiller', colour: 'text-warning' },
  down: { icon: CircleX, word: 'En panne', colour: 'text-dangerText' },
  off: { icon: CircleMinus, word: 'Inactive', colour: 'text-textDim' },
}

/** The state of one line of the instance: a shape and a word, never the colour alone. */
export function HealthState({ level }: { level: HealthLevel }) {
  const { icon: Icon, word, colour } = STATES[level]
  return (
    <span className={`flex shrink-0 items-center gap-1.5 text-sm font-medium ${colour}`}>
      <Icon size={16} aria-hidden />
      {word}
    </span>
  )
}
