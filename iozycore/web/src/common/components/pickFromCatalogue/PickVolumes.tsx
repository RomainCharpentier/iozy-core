import { useState } from 'react'
import { Jaquette } from '@/common/components/Jaquette'
import { coverImageUrlFrom } from '@/common/lib/coverImage'
import type { EntityResponse } from '@/common/types/api'
import type { KnownVolumes } from './pickable'

/** A typing slip ("1400") must not draw a thousand tiles. */
const HIGHEST = 300

const upTo = (last: number) => Array.from({ length: last }, (_, i) => i + 1)

/** Which volumes of one series: all of them, up to a number, or one by one. */
export function PickVolumes({
  work,
  known,
  picked,
  onChange,
}: {
  work: EntityResponse
  known: KnownVolumes
  picked: ReadonlySet<number>
  onChange: (next: ReadonlySet<number>) => void
}) {
  const [typed, setTyped] = useState('')
  // The catalogue may stop before the collection does: a higher number adds its places.
  const last = Math.max(known.last, ...picked)
  const full = picked.size === last

  function typeLast(value: string) {
    setTyped(value)
    const number = Math.min(Math.floor(Number(value)), HIGHEST)
    onChange(new Set(number >= 1 ? upTo(number) : []))
  }

  function toggle(number: number) {
    setTyped('')
    const next = new Set(picked)
    if (!next.delete(number)) next.add(number)
    onChange(next)
  }

  return (
    <section aria-label={work.title} className="flex flex-col gap-3 border-t border-line pt-5">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="w-full min-w-0 sm:w-72">
          <h3 className="text-section font-semibold">{work.title}</h3>
          <p className="text-sm text-textDim tabular-nums">
            {picked.size} sur {last}
            {known.edition && ` · ${known.edition}`}
          </p>
        </div>
        <label className="flex items-center gap-2 text-sm text-textDim">
          Jusqu’au tome
          <input
            type="number"
            inputMode="numeric"
            min={1}
            max={HIGHEST}
            value={typed}
            onChange={(e) => typeLast(e.target.value)}
            className="champ w-20"
          />
        </label>
        <button
          type="button"
          onClick={() => {
            setTyped('')
            onChange(new Set(full ? [] : upTo(last)))
          }}
          className="btn-secondaire"
        >
          {full ? 'Aucun' : `Les ${last}`}
        </button>
      </div>
      <ol className="flex flex-wrap gap-2">
        {upTo(last).map((number) => {
          const on = picked.has(number)
          return (
            <li key={number}>
              <button
                type="button"
                aria-pressed={on}
                aria-label={`Tome ${number}`}
                onClick={() => toggle(number)}
                className={`relative flex h-[4.5rem] w-12 items-end justify-center overflow-hidden rounded-sm bg-surface ${on ? 'ring-2 ring-accent' : 'ring-1 ring-lineStrong'}`}
              >
                {on && (
                  <Jaquette
                    src={known.covers.get(number) ?? coverImageUrlFrom(work.attributes)}
                    className="absolute inset-0 h-full w-full object-cover"
                    repli={null}
                  />
                )}
                <span className={`relative w-full py-0.5 text-center font-display text-sm font-bold ${on ? 'bg-accent text-accentInk' : 'text-textDim'}`}>{number}</span>
              </button>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
