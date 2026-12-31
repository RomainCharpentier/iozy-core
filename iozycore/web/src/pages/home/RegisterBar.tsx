import { useEffect, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Loader2, X } from 'lucide-react'
import { ErrorBanner } from '@/common/components/ErrorBanner'
import { coverImageUrlFrom } from '@/common/lib/coverImage'
import { doneFirst } from '@/common/lib/experiences'
import { declaredAspectClassName } from '@/common/lib/entityTypeVisuals'
import { indicesDe } from '@/common/lib/indicesOeuvre'
import { collecteParTome } from '@/common/lib/typeDeCollection'
import { Couverture } from '@/common/components/Tuile'
import { VolumesUpTo } from '@/common/components/VolumesUpTo'
import { isVolumeCount } from '@/common/lib/volumeCount'
import { detailsQuery, useRegister, type ToRegister } from '@/common/hooks/useRegister'

const RATINGS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]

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
  // Its height changes with the width and with a refusal: the message of the last work stands just above (index.css).
  useEffect(() => {
    const measure = () => {
      if (bar.current) document.body.style.setProperty('--barre-ajout', `${window.innerHeight - bar.current.offsetTop}px`)
    }
    measure()
    window.addEventListener('resize', measure)
    return () => {
      window.removeEventListener('resize', measure)
      document.body.style.removeProperty('--barre-ajout')
    }
  }, [register.error])

  const count = Number(volumes)
  const valid = !byVolume || isVolumeCount(volumes)
  const total = byVolume ? indicesDe(work.attributes).totalVolumes : undefined
  const canRate = doneFirst(work.type.allowedExperienceTypes).length > 0

  return (
    <form
      ref={bar}
      tabIndex={-1}
      role="dialog"
      data-barre-ajout=""
      aria-label={work.title}
      onKeyDown={(event) => {
        if (event.key === 'Escape') onClose()
      }}
      onSubmit={(event) => {
        event.preventDefault()
        if (valid && !register.isPending) register.mutate({ work: { ...work, cover }, volumes: count, rating }, { onSuccess: onAdded })
      }}
      className="entree-douce fixed inset-x-3 bottom-24 z-40 mx-auto flex max-w-(--largeur-page) flex-col gap-3 rounded-[1.375rem] bg-surface2 p-4 shadow-2xl outline-none lg:inset-x-8 lg:bottom-5.5"
    >
      {register.error && (
        <div role="alert">
          <ErrorBanner message={`${work.title} n’a pas été ajouté : ${register.error.message}`} />
        </div>
      )}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 xl:flex-nowrap">
        <div className="flex min-w-0 flex-1 basis-60 items-center gap-4">
          <Couverture objet={{ titre: '', couverture: cover }} aspect={declaredAspectClassName(work.type) ?? 'aspect-[2/3]'} className="h-16 shrink-0 rounded-md xl:h-[5.125rem]" />
          <p className="line-clamp-2 min-w-0 font-display text-xl leading-tight font-bold tracking-[-0.03em] xl:text-2xl">{work.title}</p>
        </div>
        {byVolume && (
          <div className="flex max-w-full items-center gap-2">
            <VolumesUpTo value={volumes} onChange={setVolumes} total={total} />
          </div>
        )}
        {canRate && (
          <div role="group" aria-label="Ma note sur 10" className="flex w-full items-center gap-2 sm:w-auto">
            <span aria-hidden="true" className="text-sm font-semibold">
              Note
            </span>
            <div className="flex flex-1 overflow-hidden rounded-full bg-textPrimary/12">
              {RATINGS.map((n) => (
                <button
                  key={n}
                  type="button"
                  aria-pressed={rating === n}
                  onClick={() => setRating(rating === n ? null : n)}
                  className={`h-11.5 min-w-0 flex-1 font-display text-lg font-bold tabular-nums sm:w-10 sm:flex-none ${rating === n ? 'bg-vive text-encreVive' : 'hover:bg-textPrimary/12'}`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
        )}
        <div className="flex flex-1 items-center gap-1 xl:flex-none">
          <button type="submit" disabled={!valid || register.isPending} className="btn-primaire min-h-12.5 flex-1 px-6 text-base">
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
