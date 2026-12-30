import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeft, ChevronRight, type LucideIcon } from 'lucide-react'
import { mouvementReduit } from '@/common/lib/motion'
import { Tuile } from '@/common/components/Tuile'

/** A cover in a row. */
export interface Objet {
  cle: string
  titre: string
  sousTitre: string
  couverture: string | null
  secours?: string | null
  entityTypeId: string | null
  lien: string
}

/** Covers of one size, whatever the shape of the work, in a row that scrolls. */
export function Rangee({
  objets,
  onPick,
  action,
  wrap = false,
}: {
  objets: Objet[]
  /** Instead of opening the page of the work. */
  onPick?: (cle: string) => void
  /** The gestures on the corner of a cover, beside its button and never inside it. */
  action?: (cle: string) => ReactNode
  /** All of them in view, on as many lines as it takes. */
  wrap?: boolean
}) {
  const row = useRef<HTMLUListElement>(null)
  const [more, setMore] = useState({ before: false, after: false })
  const measure = () => {
    const el = row.current
    if (el) setMore({ before: el.scrollLeft > 4, after: el.scrollLeft + el.clientWidth < el.scrollWidth - 4 })
  }
  useEffect(() => {
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [objets.length])
  const move = (way: 1 | -1) => row.current?.scrollBy({ left: way * row.current.clientWidth * 0.8, behavior: mouvementReduit() ? 'auto' : 'smooth' })

  return (
    <div className="relative">
      <ul
        ref={row}
        onScroll={measure}
        className={
          `rangee-entree ${wrap
            ? 'grid grid-cols-3 gap-x-3.5 gap-y-5 sm:grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] lg:gap-5'
            : '-my-1.5 flex snap-x scroll-px-1.5 gap-3.5 overflow-x-auto py-1.5 [scrollbar-width:none] lg:gap-5 [&::-webkit-scrollbar]:hidden'}`
        }
      >
        {objets.map((o) => (
          <li key={o.cle} className={`relative ${wrap ? 'min-w-0' : `${action ? 'w-28 lg:w-[8.625rem]' : 'w-[7.375rem] lg:w-[9.875rem]'} shrink-0 snap-start`}`}>
            {onPick ? (
              <button type="button" onClick={() => onPick(o.cle)} title={o.titre} className="group block w-full text-left">
                <Tuile objet={o} />
              </button>
            ) : (
              <Link to={o.lien} title={o.titre} className="group block">
                <Tuile objet={o} />
              </Link>
            )}
            {action && <div className="pointer-events-none absolute inset-x-0 top-0 flex aspect-[7/10] items-end justify-end gap-1.5 p-2 [&>*]:pointer-events-auto">{action(o.cle)}</div>}
          </li>
        ))}
      </ul>
      {/* A mouse has no sideways gesture; the keyboard reaches the covers themselves. */}
      {!wrap && more.before && <Arrow icon={ChevronLeft} onClick={() => move(-1)} className="left-2" />}
      {!wrap && more.after && <Arrow icon={ChevronRight} onClick={() => move(1)} className="right-2" />}
    </div>
  )
}

function Arrow({ icon: Icon, onClick, className }: { icon: LucideIcon; onClick: () => void; className: string }) {
  return (
    <button
      type="button"
      tabIndex={-1}
      aria-hidden="true"
      onClick={onClick}
      className={`absolute top-[5.6rem] hidden size-12 items-center justify-center rounded-full bg-textPrimary text-background shadow-token-elevated lg:flex ${className}`}
    >
      <Icon size={22} />
    </button>
  )
}
