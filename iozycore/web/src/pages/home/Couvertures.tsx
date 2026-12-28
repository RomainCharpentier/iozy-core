import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { Jaquette } from '@/common/components/Jaquette'
import { ratioOf, type AspectDe } from './formes'
import type { Objet } from './scene'

export function Couverture({ objet, aspect, className }: { objet: { titre: string; couverture: string | null; secours?: string | null }; aspect: string; className: string }) {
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
export function Rangee({ objets, aspectDe, raisonEntiere = false }: { objets: Objet[]; aspectDe: AspectDe; raisonEntiere?: boolean }) {
  return (
    <ul className="defilement-discret flex gap-3 overflow-x-auto pb-1 lg:gap-3.5 lg:overflow-visible">
      {objets.map((o) => (
        <li
          key={o.cle}
          style={{ '--r': ratioOf(aspectDe(o.entityTypeId)) } as CSSProperties}
          className="w-[calc(var(--r)*9rem)] shrink-0 lg:w-auto lg:max-w-[calc(var(--r)*15rem)] lg:min-w-0 lg:shrink lg:grow-(--r) lg:basis-0"
        >
          <Link to={o.lien} title={o.titre} className="block">
            <Couverture objet={o} aspect={aspectDe(o.entityTypeId)} className="w-full" />
            <span className="mt-1.5 line-clamp-2 text-xs font-semibold">{o.titre}</span>
            {o.sousTitre && <span className={`${raisonEntiere ? 'block' : 'line-clamp-2'} text-xs text-textDim`}>{o.sousTitre}</span>}
          </Link>
        </li>
      ))}
    </ul>
  )
}
