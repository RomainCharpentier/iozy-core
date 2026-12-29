import type { ReactNode } from 'react'
import { Check } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Jaquette } from '@/common/components/Jaquette'
import { TexteCoupe } from '@/common/components/TexteCoupe'
import { formaterEuros } from '@/common/lib/formats'
import type { ToBuyLineDto } from '@/common/types/api'
import { MenuLigne } from './MenuLigne'
import type { Arret } from './useArreterDeVouloir'

/**
 * One series, one card (owner's mockup, 2026-12-29): the next thing to buy, in
 * its own cover, what comes after, and a button that names what it registers.
 * A series opens the panel of all it lacks; a single object opens its page.
 */
export function MissingCard({
  line,
  typeLabel,
  reason,
  price,
  onOpen,
  onTake,
  onStop,
  onSetAside,
}: {
  line: ToBuyLineDto
  typeLabel: string
  /** Why it is there, or what comes after: "sorti le 27 novembre", "puis 9 autres". */
  reason: string
  /** What everything the series lacks costs, when a price is known; an estimate. */
  price: { montant: number; base: string | null } | null
  onOpen: () => void
  /** Absent for a guest, and for what is not out yet. */
  onTake?: () => void
  /** The "…" menu. Absent for a guest. */
  onStop?: (arret: Arret) => void
  onSetAside?: () => void
}) {
  const next = line.elements[0]
  const whole = !next || next.key === 'work'
  const face: ReactNode = (
    <>
      <span className="mb-2.5 flex h-59 items-end">
        <Jaquette
          src={next?.coverImageUrl}
          secours={line.coverImageUrl}
          className="max-h-full max-w-full rounded-md shadow-token-elevated"
          repli={
            <span aria-hidden="true" className="flex h-full w-40 max-w-full items-center justify-center rounded-md bg-surface2 font-display text-5xl font-bold text-textDim">
              {next?.number ?? line.title.charAt(0).toUpperCase()}
            </span>
          }
        />
      </span>
      <TexteCoupe texte={line.title} className="block truncate pr-9 font-semibold text-textPrimary" />
      <TexteCoupe texte={whole ? typeLabel : next.label} className="block truncate font-display text-[1.3125rem] leading-snug font-bold tracking-[-0.02em] text-accentText" />
    </>
  )
  const faceClass = 'block w-full rounded-md text-left hover:bg-transparent'
  return (
    <li className="relative flex min-w-0 flex-col">
      {line.elements.length > 1 ? (
        <button type="button" onClick={onOpen} aria-haspopup="dialog" className={faceClass}>
          {face}
        </button>
      ) : (
        <Link to={`/entity/${line.entityId}`} className={faceClass}>
          {face}
        </Link>
      )}
      <p className="mb-2.5 min-h-5 text-sm text-textDim">
        {reason}
        {price && (
          <>
            {reason && ' · '}
            <span className="whitespace-nowrap">
              ≈ {formaterEuros(price.montant)}
              {price.base && <span className="sr-only"> ({price.base})</span>}
            </span>
          </>
        )}
      </p>
      {onStop && (
        // Beside the title, under the cover: 236 px of cover, then its margin.
        <div className="absolute top-58 -right-2.5">
          <MenuLigne
            ligne={line}
            onArreter={onStop}
            onEcarter={onSetAside && line.kind !== 'WISH' && line.elements.some((e) => e.key !== 'work' && e.state !== 'WANTED') ? onSetAside : undefined}
          />
        </div>
      )}
      {onTake && (
        // The second click of a double click would register the next volume, which has just taken the place of this one.
        <button type="button" onClick={(event) => event.detail < 2 && onTake()} className="btn-plat mt-auto min-h-11 w-full min-w-0 bg-textPrimary/12 px-4 hover:bg-textPrimary/20">
          <Check size={15} strokeWidth={3} aria-hidden="true" className="shrink-0" />
          {whole ? (
            <span>
              Je l’ai <span className="sr-only">: {line.title}</span>
            </span>
          ) : (
            <span className="truncate">
              J’ai {next.number !== null ? `le ${next.number}` : next.label} <span className="sr-only">de {line.title}</span>
            </span>
          )}
        </button>
      )}
    </li>
  )
}
