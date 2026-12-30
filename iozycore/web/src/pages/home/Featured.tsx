import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Heart } from 'lucide-react'
import { Couverture } from '@/common/components/Tuile'
import type { PitchDto } from '@/common/api/home'
import { creatorFrom } from '@/common/lib/creatorInfo'
import { alreadyDone } from '@/common/lib/experiences'
import type { EntityTypeDto } from '@/common/types/api'
import type { Mine, Reco } from './composeHome'
import { factsOf } from './facts'
import { featuredCover } from './formes'

/** The buttons of the home page are one size above the rest: they are what one comes for. */
const LARGE = 'min-h-12.5 px-5.5 text-base'

const RATINGS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]

/** One idea, large: what it is about, the works it comes from, and the four answers one can give. */
export function Featured({
  reco,
  type,
  pitch,
  writing,
  aspectDe,
  focus,
  busy,
  onHave,
  onWant,
  onKnow,
  onDismiss,
}: {
  reco: Reco
  type: EntityTypeDto | undefined
  pitch: PitchDto | null
  /** The text is on its way: its place is kept. */
  writing: boolean
  aspectDe: (typeId: string | null) => string
  /** Chosen in a row below: the reading starts here. */
  focus: boolean
  busy: boolean
  onHave: () => void
  onWant: () => void
  /** "Déjà lu", with a rating or none. Resolves when the answer is recorded, or refused. */
  onKnow: (rating: number | null) => Promise<unknown>
  onDismiss: () => void
}) {
  const heading = useRef<HTMLHeadingElement>(null)
  /** The title whose rating is asked: another idea shows its own answers. */
  const [asking, setAsking] = useState<string | null>(null)
  const done = alreadyDone(type)
  const facts = factsOf(reco.attributes, type, pitch)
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
          className="mt-1.5 font-display text-[clamp(2.375rem,4.2vw,4.625rem)] leading-[1.02] font-bold tracking-[-0.04em] text-balance break-words outline-none"
        >
          {reco.title}
        </h1>
        {pitch?.summary ? (
          <p className="entree-douce mt-4 max-w-[36em] text-[clamp(1.125rem,1.35vw,1.4375rem)] leading-[1.45] text-pretty">{pitch.summary}</p>
        ) : (
          writing && <div aria-hidden="true" className="squelette mt-4 h-[4.35em] max-w-[36em] rounded-xl text-[clamp(1.125rem,1.35vw,1.4375rem)]" />
        )}
        {facts.length > 0 && (
          <ul aria-label="En bref" className="mt-4.5 flex flex-wrap gap-x-6.5 gap-y-1.5 font-semibold">
            {facts.map((fact) => (
              <li key={fact}>{fact}</li>
            ))}
          </ul>
        )}
        {reco.from.length > 0 ? (
          <div className="mt-6.5 flex items-center gap-5">
            <ul className="flex shrink-0 gap-5">
              {reco.from.map((work) => (
                <li key={work.entityId}>
                  <Owned work={work} />
                </li>
              ))}
            </ul>
            <p className="font-semibold">
              <span className="block text-[0.9375rem] text-textDim">{reco.fromLiked ? 'Parce que tu as aimé' : 'Parce que tu as'}</span>
              {reco.from
                .slice(0, 2)
                .map((work) => work.title)
                .join(' et ')}
            </p>
          </div>
        ) : (
          <p className="mt-6 max-w-[44ch] text-pretty">{reco.why}</p>
        )}
        {asking === reco.title ? (
          <Rate onRate={onKnow} onClose={() => setAsking(null)} />
        ) : (
          <div className="mt-7.5 flex flex-wrap gap-2.5">
            <button type="button" onClick={onHave} className={`btn-primaire ${LARGE}`}>
              Je l’ai
            </button>
            <button type="button" onClick={onWant} disabled={busy} className={`btn-plat ${LARGE}`}>
              <Heart size={20} aria-hidden="true" />
              Je le veux
            </button>
            {done && (
              <button type="button" onClick={() => setAsking(reco.title)} className={`btn-plat ${LARGE}`}>
                Déjà {done.word}
              </button>
            )}
            <button type="button" onClick={onDismiss} className={`btn-discret ${LARGE}`}>
              Pas pour moi
            </button>
          </div>
        )}
      </div>
    </section>
  )
}

/** One's rating of a work read elsewhere, in the place of the answers. */
function Rate({ onRate, onClose }: { onRate: (rating: number | null) => Promise<unknown>; onClose: () => void }) {
  /** undefined until one answers; null for "Sans note". */
  const [given, setGiven] = useState<number | null>()
  const first = useRef<HTMLButtonElement>(null)
  useEffect(() => first.current?.focus({ preventScroll: true }), [])

  function rate(rating: number | null) {
    if (given !== undefined) return
    setGiven(rating)
    void onRate(rating).finally(onClose)
  }

  return (
    <div
      role="group"
      aria-label="Ta note sur 10"
      aria-busy={given !== undefined}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && given === undefined) onClose()
      }}
      className="mt-7.5 flex flex-wrap items-center gap-2.5"
    >
      <span aria-hidden="true" className="font-semibold text-textDim">
        Ta note
      </span>
      <div className="flex w-full overflow-hidden rounded-full bg-surface2 sm:w-auto">
        {RATINGS.map((n) => (
          <button
            key={n}
            ref={n === 1 ? first : undefined}
            type="button"
            aria-pressed={given === n}
            onClick={() => rate(n)}
            className={`h-12.5 min-w-0 flex-1 font-display text-[1.1875rem] font-bold tabular-nums focus-visible:outline-offset-[-4px] sm:w-12 sm:flex-none ${given === n ? 'bg-vive text-encreVive' : given === undefined ? 'hover:bg-vive hover:text-encreVive' : ''}`}
          >
            {n}
          </button>
        ))}
      </div>
      <button type="button" onClick={() => rate(null)} disabled={given !== undefined} className={`btn-discret ${LARGE}`}>
        Sans note
      </button>
    </div>
  )
}

/** A work one knows, small, with one's rating on its corner. */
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
