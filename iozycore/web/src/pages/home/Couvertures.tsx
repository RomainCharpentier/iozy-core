import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { Jaquette } from '@/common/components/Jaquette'
import { ratioOf, type AspectDe } from './formes'
import type { Objet } from './composeHome'

export function Couverture({ objet, aspect, className }: { objet: { titre: string; couverture: string | null | undefined; secours?: string | null }; aspect: string; className: string }) {
  return (
    <div className={`${aspect} ${className} overflow-hidden rounded bg-surface`}>
      <Jaquette
        src={objet.couverture}
        secours={objet.secours}
        className="h-full w-full object-cover"
        repli={<span className="flex h-full items-end p-2 text-xs font-semibold text-textDim">{objet.titre}</span>}
      />
    </div>
  )
}

/** Covers of one height that fill the row, each as wide as its shape asks. On a phone, the row scrolls. */
export function Rangee({ objets, aspectDe, onPick }: { objets: Objet[]; aspectDe: AspectDe; /** Instead of opening the page of the work. */ onPick?: (cle: string) => void }) {
  return (
    <ul className="defilement-discret flex gap-3 overflow-x-auto pb-1 lg:gap-3.5 lg:overflow-visible">
      {objets.map((o) => (
        <li
          key={o.cle}
          style={{ '--r': ratioOf(aspectDe(o.entityTypeId)) } as CSSProperties}
          className="w-[calc(var(--r)*9rem)] shrink-0 lg:w-auto lg:max-w-[calc(var(--r)*15rem)] lg:min-w-0 lg:shrink lg:grow-(--r) lg:basis-0"
        >
          {onPick ? (
            <button type="button" onClick={() => onPick(o.cle)} title={o.titre} className="block w-full text-left active:scale-[0.98]">
              <Tuile objet={o} aspect={aspectDe(o.entityTypeId)} />
            </button>
          ) : (
            <Link to={o.lien} title={o.titre} className="block">
              <Tuile objet={o} aspect={aspectDe(o.entityTypeId)} />
            </Link>
          )}
        </li>
      ))}
    </ul>
  )
}

function Tuile({ objet, aspect }: { objet: Objet; aspect: string }) {
  return (
    <>
      <Couverture objet={objet} aspect={aspect} className="w-full" />
      <span className="mt-1.5 line-clamp-2 text-xs font-semibold">{objet.titre}</span>
      {objet.sousTitre && <span className="line-clamp-2 text-xs text-textDim">{objet.sousTitre}</span>}
    </>
  )
}
