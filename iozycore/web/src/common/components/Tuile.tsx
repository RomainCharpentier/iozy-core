import type { ReactNode } from 'react'
import { Jaquette } from './Jaquette'

export function Couverture({ objet, aspect, className, titled }: { objet: { titre: string; couverture: string | null | undefined; secours?: string | null }; aspect: string; className: string; /** The title is written beside the cover. */ titled?: boolean }) {
  return (
    <div data-face="" className={`${aspect} ${className} overflow-hidden bg-surface ${/\brounded-/.test(className) ? '' : 'rounded'}`}>
      <Jaquette
        src={objet.couverture}
        secours={objet.secours}
        className="h-full w-full object-cover"
        repli={<span aria-hidden={titled} className={`flex h-full p-2 text-xs font-semibold text-textDim ${titled ? '' : 'items-end'}`}>{objet.titre}</span>}
      />
    </div>
  )
}

/** A work in a row or a grid: every cover the same size, whatever the shape of the work. */
export function Tuile({ objet, estompe = false }: { /** Not mine yet: the cover fades, never the words. */ estompe?: boolean; objet: { titre: string; sousTitre?: ReactNode; couverture: string | null | undefined; secours?: string | null } }) {
  return (
    <>
      <Couverture
        objet={objet}
        titled
        aspect="aspect-[7/10]"
        className={`w-full rounded-lg transition-[transform,opacity] duration-200 group-hover:-translate-y-1 group-active:scale-[0.98] motion-reduce:transition-none ${estompe ? 'opacity-50 group-hover:opacity-100 group-focus-visible:opacity-100' : ''}`}
      />
      <span className="mt-2 line-clamp-2 text-sm leading-tight font-semibold lg:text-[0.9375rem]">{objet.titre}</span>
      {objet.sousTitre && <span className="mt-0.5 block truncate text-sm text-textDim">{objet.sousTitre}</span>}
    </>
  )
}
