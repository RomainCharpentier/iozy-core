import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { Heart } from 'lucide-react'
import { creatorFrom } from '@/common/lib/creatorInfo'
import type { EntityTypeDto } from '@/common/types/api'
import type { Mine, Reco } from './composeHome'
import { Couverture } from './Couvertures'
import { featuredCover } from './formes'

/** One idea, large: what it is, the works it comes from, and the three answers one can give. */
export function Featured({
  reco,
  type,
  aspectDe,
  focus,
  busy,
  onHave,
  onWant,
  onDismiss,
}: {
  reco: Reco
  type: EntityTypeDto | undefined
  aspectDe: (typeId: string | null) => string
  /** Chosen in a row below: the reading starts here. */
  focus: boolean
  busy: boolean
  onHave: () => void
  onWant: () => void
  onDismiss: () => void
}) {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    if (focus) heading.current?.focus({ preventScroll: true })
  }, [focus, reco.title])

  return (
    <section aria-label="Pour toi" className="grid items-center gap-5 sm:grid-cols-[auto_minmax(0,1fr)] lg:gap-10">
      <Couverture objet={{ titre: reco.title, couverture: reco.imageUrl }} aspect={aspectDe(reco.entityTypeId)} className={featuredCover(aspectDe(reco.entityTypeId))} />
      <div className="flex min-w-0 flex-col">
        <h1
          ref={heading}
          tabIndex={-1}
          aria-live="polite"
          className="font-display text-4xl leading-[0.95] font-bold tracking-[-0.04em] text-balance break-words outline-none lg:text-6xl 2xl:text-[5rem]"
        >
          {reco.title}
        </h1>
        <p className="mt-3 text-textDim">{[type?.label, creatorFrom(reco.attributes)].filter(Boolean).join(' · ')}</p>
        <div className="mt-6 flex items-center gap-4">
          {reco.from.length > 0 && (
            <ul className="flex shrink-0 gap-3">
              {reco.from.map((work) => (
                <li key={work.entityId}>
                  <Owned work={work} aspect={aspectDe(work.entityTypeId)} />
                </li>
              ))}
            </ul>
          )}
          <p className="max-w-[44ch] text-pretty">{reco.why}</p>
        </div>
        <div className="mt-7 flex flex-wrap gap-2.5">
          <button type="button" onClick={onHave} className="btn-primaire px-6">
            Je l’ai
          </button>
          <button type="button" onClick={onWant} disabled={busy} className="btn-secondaire">
            <Heart size={16} aria-hidden="true" />
            Je le veux
          </button>
          <button type="button" onClick={onDismiss} className="btn-discret">
            Pas pour moi
          </button>
        </div>
      </div>
    </section>
  )
}

/** A work one has, small, with one's rating on its corner. */
export function Owned({ work, aspect }: { work: Mine; aspect: string }) {
  return (
    <Link
      to={`/entity/${work.entityId}`}
      title={work.title}
      aria-label={work.rating !== null ? `${work.title}, ${work.rating} sur 10` : work.title}
      className="relative block"
    >
      <Couverture objet={{ titre: '', couverture: work.cover }} aspect={aspect} className="h-16" />
      {work.rating !== null && (
        <span aria-hidden="true" className="absolute -right-2 -bottom-2 flex size-7 items-center justify-center rounded-full bg-vive font-display text-sm font-bold text-encreVive tabular-nums">
          {work.rating}
        </span>
      )}
    </Link>
  )
}
