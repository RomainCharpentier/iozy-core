import { useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { UNSAFE_LocationContext as LocationContext } from 'react-router-dom'
import { NAV_ITEMS } from '@/common/components/layout/navItems'
import { changerDePage, naviguerAvecVol, type Sens } from '@/common/lib/volJaquette'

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

/**
 * Every change of page moves, whoever asked for it (a link, a button, a
 * redirect): the app below keeps the old address until the browser has taken
 * the picture of the old page, then both pages cross. A cover clicked on the
 * way to a work flies to its place there.
 *
 * <p>Back and forward stay direct: the browser puts the scroll back itself,
 * at once, and needs the page to be there (see useScrollToTopOnNavigation).
 */
export function PageTransitions({ children }: { children: ReactNode }) {
  const live = useContext(LocationContext)
  const [shown, setShown] = useState(live)
  const latest = useRef(live)
  const clicked = useRef<{ cover: HTMLElement; at: number } | null>(null)

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const cover = (event.target as Element).closest('a, button')?.querySelector<HTMLElement>('[data-face]')
      clicked.current = cover ? { cover, at: Date.now() } : null
    }
    document.addEventListener('click', onClick, true)
    return () => document.removeEventListener('click', onClick, true)
  }, [])

  const { pathname } = live.location
  const samePage = pathname === shown.location.pathname || live.navigationType === 'POP'
  useLayoutEffect(() => {
    latest.current = live
    // The last address wins when two pages are asked in a row.
    const show = () => setShown(latest.current)
    if (samePage) return show()
    const click = clicked.current
    clicked.current = null
    const flies = /^\/(entity\/|apercu)/.test(pathname) && click && click.cover.isConnected && Date.now() - click.at < CLICK_MS
    if (flies) naviguerAvecVol(click.cover, show)
    else changerDePage(show, direction(shown.location.pathname, pathname))
  }, [live, pathname, samePage, shown.location.pathname])

  return <LocationContext.Provider value={samePage ? live : shown}>{children}</LocationContext.Provider>
}
