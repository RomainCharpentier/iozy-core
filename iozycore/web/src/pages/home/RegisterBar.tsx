import { useEffect, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Loader2, Minus, Plus, X } from 'lucide-react'
import { ErrorBanner } from '@/common/components/ErrorBanner'
import { coverImageUrlFrom } from '@/common/lib/coverImage'
import { doneFirst } from '@/common/lib/experiences'
import { declaredAspectClassName } from '@/common/lib/entityTypeVisuals'
import { indicesDe } from '@/common/lib/indicesOeuvre'
import { collecteParTome } from '@/common/lib/typeDeCollection'
import { Couverture } from './Couvertures'
import { detailsQuery, useRegister, type ToRegister } from './useRegister'

/** What the server takes in one import. */
const MAX_VOLUMES = 500
const RATINGS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
const ROUND = 'flex size-11 shrink-0 items-center justify-center rounded-full bg-surface2 text-textPrimary hover:bg-surface disabled:opacity-40'

/** The one place to register a work: how many volumes, what one thinks of it. Give it the work as key. */
export function RegisterBar({ work, onClose, onAdded }: { work: ToRegister; onClose: () => void; onAdded: () => void }) {
  const byVolume = collecteParTome(work.type.code)
  const [volumes, setVolumes] = useState('1')
  const [rating, setRating] = useState<number | null>(null)
  const register = useRegister()
  const details = useQuery(detailsQuery(work))
  const cover = work.cover ?? coverImageUrlFrom(details.data)
  const bar = useRef<HTMLFormElement>(null)

  useEffect(() => bar.current?.focus({ preventScroll: true }), [])

  const count = Number(volumes)
  const valid = !byVolume || (Number.isInteger(count) && count >= 1 && count <= MAX_VOLUMES)
  const step = (by: number) => setVolumes(String(Math.min(MAX_VOLUMES, Math.max(1, (valid ? count : 1) + by))))
  const total = byVolume ? indicesDe(work.attributes).totalVolumes : undefined
  const canRate = doneFirst(work.type.allowedExperienceTypes).length > 0

  return (
    <form
      ref={bar}
      tabIndex={-1}
      role="dialog"
      aria-label={work.title}
      onKeyDown={(event) => {
        if (event.key === 'Escape') onClose()
      }}
      onSubmit={(event) => {
        event.preventDefault()
        if (valid && !register.isPending) register.mutate({ work: { ...work, cover }, volumes: count, rating }, { onSuccess: onAdded })
      }}
      className="barre-verre fixed inset-x-3 bottom-24 z-40 flex flex-col gap-3 rounded-3xl p-3 shadow-token-elevated ring-1 ring-ligneVerre outline-none lg:inset-x-8 lg:bottom-8 2xl:mx-auto 2xl:max-w-[100rem]"
    >
      {register.error && (
        <div role="alert">
          <ErrorBanner message={`${work.title} n’a pas été ajouté : ${register.error.message}`} />
        </div>
      )}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 xl:flex-nowrap">
        <div className="flex min-w-0 flex-1 basis-60 items-center gap-4">
          <Couverture objet={{ titre: '', couverture: cover }} aspect={declaredAspectClassName(work.type) ?? 'aspect-[2/3]'} className="h-16 shrink-0 xl:h-20" />
          <p className="line-clamp-2 min-w-0 font-display text-xl font-bold">{work.title}</p>
        </div>
        {byVolume && (
          <div className="flex items-center gap-2">
            <label htmlFor="last-volume" className="text-sm font-semibold whitespace-nowrap">
              Tomes 1 à
            </label>
            <button type="button" onClick={() => step(-1)} disabled={valid && count <= 1} aria-label="Un tome de moins" className={ROUND}>
              <Minus size={18} aria-hidden="true" />
            </button>
            <input
              id="last-volume"
              inputMode="numeric"
              autoComplete="off"
              value={volumes}
              onChange={(event) => setVolumes(event.target.value.replace(/\D/g, ''))}
              aria-invalid={!valid}
              className="h-11 w-14 rounded-xl bg-transparent text-center font-display text-2xl font-bold tabular-nums"
            />
            <button type="button" onClick={() => step(1)} aria-label="Un tome de plus" className={ROUND}>
              <Plus size={18} aria-hidden="true" />
            </button>
            {total !== undefined && total > 1 && (
              <button type="button" aria-pressed={count === total} onClick={() => setVolumes(String(total))} className="btn-discret">
                Tous, {total}
              </button>
            )}
          </div>
        )}
        {canRate && (
          <div role="group" aria-label="Ma note sur 10" className="flex w-full items-center gap-2 sm:w-auto">
            <span aria-hidden="true" className="text-sm font-semibold">
              Note
            </span>
            <div className="flex flex-1 overflow-hidden rounded-full bg-surface2">
              {RATINGS.map((n) => (
                <button
                  key={n}
                  type="button"
                  aria-pressed={rating === n}
                  onClick={() => setRating(rating === n ? null : n)}
                  className={`h-11 min-w-0 flex-1 font-display text-base font-bold tabular-nums sm:w-10 sm:flex-none ${rating === n ? 'bg-vive text-encreVive' : 'text-textPrimary hover:bg-surface'}`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
        )}
        <div className="flex flex-1 items-center gap-1 xl:flex-none">
          <button type="submit" disabled={!valid || register.isPending} className="btn-primaire flex-1 px-6">
            {register.isPending && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
            Ajouter
          </button>
          <button type="button" onClick={onClose} aria-label="Fermer" className="btn-discret min-w-11">
            <X size={18} aria-hidden="true" />
          </button>
        </div>
      </div>
    </form>
  )
}
