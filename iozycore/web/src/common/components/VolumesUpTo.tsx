import { useId } from 'react'
import { Minus, Plus } from 'lucide-react'
import { isVolumeCount, MAX_VOLUMES } from '@/common/lib/volumeCount'

const RAISED = 'bg-textPrimary/12'
const ROUND = `flex size-11.5 shrink-0 items-center justify-center rounded-full ${RAISED} hover:bg-textPrimary/20 disabled:opacity-40`

/** "Tomes 1 à 12": how many volumes of a series one has. The value is the text of the field. */
export function VolumesUpTo({ value, onChange, total }: { value: string; onChange: (value: string) => void; total?: number }) {
  const id = useId()
  const count = Number(value)
  const valid = isVolumeCount(value)
  const step = (by: number) => onChange(String(Math.min(MAX_VOLUMES, Math.max(1, (valid ? count : 1) + by))))
  return (
    <>
      <label htmlFor={id} className="font-semibold whitespace-nowrap">
        Tomes 1 à
      </label>
      <button type="button" onClick={() => step(-1)} disabled={valid && count <= 1} aria-label="Un tome de moins" className={ROUND}>
        <Minus size={18} aria-hidden="true" />
      </button>
      <input
        id={id}
        inputMode="numeric"
        autoComplete="off"
        value={value}
        onChange={(event) => onChange(event.target.value.replace(/\D/g, ''))}
        aria-invalid={!valid}
        className="h-11.5 w-15.5 min-w-10 rounded-xl bg-transparent text-center font-display text-3xl font-bold tabular-nums"
      />
      <button type="button" onClick={() => step(1)} aria-label="Un tome de plus" className={ROUND}>
        <Plus size={18} aria-hidden="true" />
      </button>
      {total !== undefined && total > 1 && (
        <button
          type="button"
          aria-pressed={count === total}
          onClick={() => onChange(String(total))}
          className={`h-11.5 rounded-full px-4 font-semibold whitespace-nowrap ${count === total ? 'bg-textPrimary text-background' : RAISED}`}
        >
          Tous, {total}
        </button>
      )}
    </>
  )
}
