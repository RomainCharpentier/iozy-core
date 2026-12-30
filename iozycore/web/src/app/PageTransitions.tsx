import { useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { UNSAFE_LocationContext as LocationContext } from 'react-router-dom'
import { mouvementReduit } from '@/common/lib/motion'
import { naviguerAvecVol, volEnCours } from '@/common/lib/volJaquette'

/** A click older than this did not ask for the page that comes. */
const CLICK_MS = 1000

/** The page on screen fades out. Null when there is nothing to fade. */
function leave(): Animation | null {
  const main = document.querySelector<HTMLElement>('main[data-grille]')
  if (!main?.querySelector(':scope > :not([data-en-attente])') || mouvementReduit() || typeof main.animate !== 'function') return null
  return main.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, easing: 'ease-out', fill: 'forwards' })
}

/**
 * Every change of page fades, whoever asked for it (a link, a button, a
 * redirect): the app below keeps the old address while the old page leaves,
 * then the blocks of the new one fade in (index.css, `entree-ecran`). Nothing
 * slides: the owner found it too much (2026-12-30). A cover
 * clicked on the way to a work flies to its place there.
 *
 * <p>The elements themselves fade, not two pictures of the screen (View
 * Transitions): Zen, a Firefox, showed nothing and then the page at once.
 *
 * <p>Back and forward do not wait for the old page: the browser puts the
 * scroll back itself, at once, and needs the page to be there (see
 * useScrollToTopOnNavigation). The new page fades in all the same.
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
      return show()
    }
    if (leaving.current) return
    const click = clicked.current
    clicked.current = null
    if (volEnCours()) return show()
    if (/^\/(entity\/|apercu)/.test(pathname) && click?.cover.isConnected && Date.now() - click.at < CLICK_MS) {
      return naviguerAvecVol(click.cover, show)
    }
    const exit = leave()
    if (!exit) return show()
    leaving.current = exit
    exit.onfinish = show
  }, [live, pathname, atOnce, from])

  return <LocationContext.Provider value={atOnce ? live : shown}>{children}</LocationContext.Provider>
}
