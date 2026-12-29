import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { Heart } from 'lucide-react'
import { Couverture } from '@/common/components/Tuile'
import { creatorFrom } from '@/common/lib/creatorInfo'
import type { EntityTypeDto } from '@/common/types/api'
import type { Mine, Reco } from './composeHome'
import { featuredCover } from './formes'

/** The buttons of the home page are one size above the rest: they are what one comes for. */
const LARGE = 'min-h-12.5 px-5.5 text-base'

/** How the server words an idea that comes from readers, not from the AI (MangaDiscovery). */
const READERS = 'Conseillé par les lecteurs de'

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
    <section aria-label="Pour toi" className="grid items-center gap-6 sm:grid-cols-[auto_minmax(0,1fr)] lg:gap-11">
      <Couverture objet={{ titre: reco.title, couverture: reco.imageUrl }} aspect={aspectDe(reco.entityTypeId)} className={featuredCover(aspectDe(reco.entityTypeId))} />
      <div className="flex min-w-0 flex-col">
        <p className="font-semibold text-textDim">{[type?.label, creatorFrom(reco.attributes)].filter(Boolean).join(' · ')}</p>
        <h1
          ref={heading}
          tabIndex={-1}
          aria-live="polite"
          className="mt-2 font-display text-[clamp(2.375rem,4.2vw,4.625rem)] leading-[1.02] font-bold tracking-[-0.04em] text-balance break-words outline-none"
        >
          {reco.title}
        </h1>
        {reco.from.length > 0 ? (
          <>
            <p className="mt-6 font-semibold text-textDim">{reco.why.startsWith(READERS) ? READERS : 'Parce que tu as'}</p>
            <div className="mt-3 flex items-center gap-5">
              <ul className="flex shrink-0 gap-5">
                {reco.from.map((work) => (
                  <li key={work.entityId}>
                    <Owned work={work} />
                  </li>
                ))}
              </ul>
              <p className="font-display text-lg leading-tight font-bold tracking-[-0.03em] lg:text-[1.375rem]">
                {reco.from
                  .slice(0, 2)
                  .map((work) => work.title)
                  .join(' et ')}
              </p>
            </div>
          </>
        ) : (
          <p className="mt-6 max-w-[44ch] text-pretty">{reco.why}</p>
        )}
        <div className="mt-7 flex flex-wrap gap-2.5">
          <button type="button" onClick={onHave} className={`btn-primaire ${LARGE}`}>
            Je l’ai
          </button>
          <button type="button" onClick={onWant} disabled={busy} className={`btn-plat ${LARGE}`}>
            <Heart size={20} aria-hidden="true" />
            Je le veux
          </button>
          <button type="button" onClick={onDismiss} className={`btn-discret ${LARGE}`}>
            Pas pour moi
          </button>
        </div>
      </div>
    </section>
  )
}

/** A work one has, small, with one's rating on its corner. */
export function Owned({ work }: { work: Mine }) {
  return (
    <Link
      to={`/entity/${work.entityId}`}
      title={work.title}
      aria-label={work.rating !== null ? `${work.title}, ${work.rating} sur 10` : work.title}
      className="relative block"
    >
      <Couverture objet={{ titre: '', couverture: work.cover }} aspect="aspect-[7/10]" className="h-[4.625rem] rounded-md" />
      {work.rating !== null && (
        <span aria-hidden="true" className="absolute -right-2 -bottom-2 flex size-7 items-center justify-center rounded-full bg-vive font-display text-sm font-bold text-encreVive tabular-nums">
          {work.rating}
        </span>
      )}
    </Link>
  )
}
