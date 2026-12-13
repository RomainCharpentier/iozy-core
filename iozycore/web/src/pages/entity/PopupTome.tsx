import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { placer, type Place } from './placerPopup'

/** Where the volume is drawn: its tile on the page, or its spine on the shelf. */
function ancreDu(numero: number): HTMLElement | null {
  return (
    document.querySelector<HTMLElement>(`[data-element-cle="volume-${numero}"]`) ??
    document.querySelector<HTMLElement>(`[data-dos-cle="${numero}"]`)
  )
}

/** The focus goes back to the volume: the spine is a button, the tile holds one. */
function rendreFocus(numero: number) {
  const ancre = ancreDu(numero)
  ;(ancre?.matches('button') ? ancre : ancre?.querySelector<HTMLElement>('button'))?.focus()
}

/**
 * The page of one volume, in a glass popup beside the volume that opened it
 * (owner, 2026-12-10, after a side panel). No veil: the series stays readable
 * behind. Escape, a click elsewhere or the cross close it, and the focus goes
 * back to the volume.
 */
export function PopupTome({ numero, onFermer, children }: { numero: number; onFermer: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const [place, setPlace] = useState<Place | null>(null)

  useLayoutEffect(() => {
    const recalculer = () => {
      const popup = ref.current
      if (!popup) return
      const ancre = ancreDu(numero)?.getBoundingClientRect() ?? null
      setPlace(placer(ancre, popup.offsetWidth, popup.offsetHeight, { w: window.innerWidth, h: window.innerHeight }))
    }
    recalculer()
    window.addEventListener('resize', recalculer)
    window.addEventListener('scroll', recalculer, true)
    return () => {
      window.removeEventListener('resize', recalculer)
      window.removeEventListener('scroll', recalculer, true)
    }
  }, [numero])

  useEffect(() => {
    ref.current?.focus()
    const fermer = () => {
      onFermer()
      rendreFocus(numero)
    }
    const surTouche = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented) fermer()
    }
    const surClic = (event: PointerEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) onFermer()
    }
    window.addEventListener('keydown', surTouche)
    document.addEventListener('pointerdown', surClic)
    return () => {
      window.removeEventListener('keydown', surTouche)
      document.removeEventListener('pointerdown', surClic)
    }
  }, [numero, onFermer])

  // A portal: a glass ancestor (backdrop-filter) would otherwise become the box of this fixed popup.
  return createPortal(
    <div
      ref={ref}
      key={numero}
      role="dialog"
      aria-label={`Tome ${numero}`}
      tabIndex={-1}
      className={`iozy-verre iozy-verre--fort fixed z-[60] flex max-h-[min(560px,calc(100vh-24px))] w-[min(380px,calc(100vw-24px))] flex-col overflow-y-auto overscroll-contain rounded-[22px] p-5 outline-none ${
        place ? 'iozy-popup-tome' : 'invisible'
      }`}
      style={place ? { left: place.left, top: place.top, transformOrigin: place.origine } : { left: 0, top: 0 }}
    >
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="font-display text-section font-bold tracking-[-0.02em] text-textPrimary">Tome {numero}</h2>
        <button
          type="button"
          onClick={() => {
            onFermer()
            rendreFocus(numero)
          }}
          aria-label="Fermer"
          className="flex size-9 items-center justify-center rounded-full text-textDim transition-colors hover:bg-surface hover:text-textPrimary"
        >
          <X size={17} aria-hidden="true" />
        </button>
      </div>
      {children}
    </div>,
    document.body,
  )
}
