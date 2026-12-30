import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { Heart, Plus, X, type LucideIcon } from 'lucide-react'
import { Couverture } from '@/common/components/Tuile'
import type { PitchDto } from '@/common/api/home'
import { creatorFrom } from '@/common/lib/creatorInfo'
import type { EntityTypeDto } from '@/common/types/api'
import type { Mine, Reco } from './composeHome'
import { factsOf } from './facts'
import { FEATURED_COVER } from './formes'

/** One idea, large: what it is about, the works it comes from, and the three answers one can give. */
export function Featured({
  reco,
  type,
  pitch,
  writing,
  focus,
  busy,
  onHave,
  onWant,
  onDismiss,
}: {
  reco: Reco
  type: EntityTypeDto | undefined
  pitch: PitchDto | null
  /** The text is on its way: its place is kept. */
  writing: boolean
  /** Chosen in a row below: the reading starts here. */
  focus: boolean
  busy: boolean
  onHave: () => void
  onWant: () => void
  onDismiss: () => void
}) {
  const heading = useRef<HTMLHeadingElement>(null)
  const facts = factsOf(reco.attributes, type, pitch)
  useEffect(() => {
    if (focus) heading.current?.focus({ preventScroll: true })
  }, [focus, reco.title])

  return (
    <section aria-label="Pour toi" className="grid items-center gap-6 sm:grid-cols-[auto_minmax(0,1fr)] lg:gap-11">
      <Couverture objet={{ titre: reco.title, couverture: reco.imageUrl }} aspect="" className={FEATURED_COVER} />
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
        <div className="mt-6.5 -ml-4.5 flex gap-1">
          <Answer icon={Plus} label="Je l’ai" onClick={onHave} />
          <Answer icon={Heart} label="Je le veux" onClick={onWant} disabled={busy} />
          <Answer icon={X} label="Pas pour moi" onClick={onDismiss} quiet />
        </div>
      </div>
    </section>
  )
}

/** An answer still to give: never filled with the vivid colour, which says "already done". */
function Answer({ icon: Icon, label, quiet = false, ...button }: { icon: LucideIcon; label: string; quiet?: boolean; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      {...button}
      className={`group flex w-26 flex-col items-center gap-2 rounded-2xl py-1 text-[0.9375rem] font-semibold whitespace-nowrap transition select-none active:scale-[0.96] disabled:pointer-events-none disabled:opacity-50 ${quiet ? 'text-textDim hover:text-textPrimary' : ''}`}
    >
      <span
        className={`flex size-17 items-center justify-center rounded-full transition-colors group-hover:bg-textPrimary/20 ${quiet ? 'ring-[1.5px] ring-textPrimary/20 ring-inset' : 'bg-textPrimary/12'}`}
      >
        <Icon size={25} aria-hidden="true" />
      </span>
      {label}
    </button>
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
