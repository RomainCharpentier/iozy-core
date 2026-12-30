import { useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { UNSAFE_LocationContext as LocationContext } from 'react-router-dom'
import { NAV_ITEMS } from '@/common/components/layout/navItems'
import { mouvementReduit } from '@/common/lib/motion'
import { direLeSens, naviguerAvecVol, volEnCours, type Sens } from '@/common/lib/volJaquette'

/** A click older than this did not ask for the page that comes. */
const CLICK_MS = 1000

/** The place of a page on the way the bar draws: its tab, then its depth. Profile and settings are at the right end. */
function place(pathname: string): number {
  const tab = NAV_ITEMS.findIndex((item) => item.activeWhen(pathname))
  return (tab < 0 ? NAV_ITEMS.length : tab) * 10 + pathname.split('/').filter(Boolean).length
}

function direction(from: string, to: string): Sens {
  const step = place(to) - place(from)
  return step > 0 ? 'avant' : step < 0 ? 'arriere' : 'monte'
}

/** The page on screen goes, on the side the next one does not come from. Null when there is nothing to move. */
function leave(way: Sens): Animation | null {
  const main = document.querySelector<HTMLElement>('main[data-grille]')
  if (!main?.querySelector(':scope > :not([data-en-attente])') || mouvementReduit() || typeof main.animate !== 'function') return null
  const x = way === 'avant' ? -56 : way === 'arriere' ? 56 : 0
  return main.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateX(${x}px)` }], {
    duration: 140,
    easing: 'ease-in',
    fill: 'forwards',
  })
}

/**
 * Every change of page moves, whoever asked for it (a link, a button, a
 * redirect): the app below keeps the old address while the old page leaves,
 * then the blocks of the new one come in (index.css, `page-entree`). A cover
 * clicked on the way to a work flies to its place there.
 *
 * <p>The elements themselves move, not two pictures of the screen (View
 * Transitions): Zen, a Firefox, showed nothing and then the page at once.
 *
 * <p>Back and forward do not wait for the old page: the browser puts the
 * scroll back itself, at once, and needs the page to be there (see
 * useScrollToTopOnNavigation). The new page comes in all the same.
 */
export function PageTransitions({ children }: { children: ReactNode }) {
  const live = useContext(LocationContext)
  const [shown, setShown] = useState(live)
  const latest = useRef(live)
  const leaving = useRef<Animation | null>(null)
  const clicked = useRef<{ cover: HTMLElement; at: number } | null>(null)

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const cover = (event.target as Element).closest('a, button')?.querySelector<HTMLElement>('[data-face]')
      clicked.current = cover ? { cover, at: Date.now() } : null
    }
    document.addEventListener('click', onClick, true)
    return () => document.removeEventListener('click', onClick, true)
  }, [])

  const from = shown.location.pathname
  const { pathname } = live.location
  const atOnce = pathname === from || live.navigationType === 'POP'
  useLayoutEffect(() => {
    latest.current = live
    // The last address wins when two pages are asked in a row.
    const show = () => {
      leaving.current = null
      setShown(latest.current)
    }
    if (atOnce) {
      leaving.current?.cancel()
      if (pathname !== from && !volEnCours()) direLeSens(direction(from, pathname))
      return show()
    }
    if (leaving.current) return
    const click = clicked.current
    clicked.current = null
    if (volEnCours()) return show()
    if (/^\/(entity\/|apercu)/.test(pathname) && click?.cover.isConnected && Date.now() - click.at < CLICK_MS) {
      return naviguerAvecVol(click.cover, show)
    }
    const way = direction(from, pathname)
    direLeSens(way)
    const exit = leave(way)
    if (!exit) return show()
    leaving.current = exit
    exit.onfinish = show
  }, [live, pathname, atOnce, from])

  return <LocationContext.Provider value={atOnce ? live : shown}>{children}</LocationContext.Provider>
}
