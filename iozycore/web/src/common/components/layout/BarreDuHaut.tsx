import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Search } from 'lucide-react'
import { Brand } from './Brand'
import { ChampRecherche } from './ChampRecherche'
import { GlobalShortcuts } from './GlobalShortcuts'
import { LienNav } from './LienNav'
import { Palette } from './Palette'
import { destinationsPour } from './navItems'
import { useAuth } from '@/common/hooks/useAuth'
import type { SearchState } from '@/common/lib/searchState'

/** It gives way first: at a fixed 300 px it pushed the profile off a 1,024 px screen.
    A page with its own large field shows only that one; Ctrl K still works there. */
const FIELD = 'max-w-[340px] min-w-0 flex-[99] cursor-text hover:bg-surface2 [body:has([data-champ-de-page])_&]:hidden'

/**
 * The top bar of the "plein cadre" redesign (lot 210), from 1024 px: it floats
 * at the top in three flat pieces, like the prototype
 * validated on 2026-12-29 - the capsule of the brand and the destinations, the
 * "Chercher ou ajouter" field, and the shortcuts with the avatar. The same
 * classes (charte `.iozy-barre`) draw the bar of IozyTest.
 *
 * <p>The field opens the {@link Palette} over the screen one is on; on the
 * search page, and for a visitor, one types in the bar itself.
 *
 * <p>The destinations are NAV_ITEMS, the list the thumb bar reads too.
 */
export function BarreDuHaut() {
  const { pathname, search } = useLocation()
  const navigate = useNavigate()
  const { estInvite } = useAuth()
  const destinations = destinationsPour(estInvite)
  const [palette, setPalette] = useState(false)

  // Ctrl K (Cmd K on a Mac) searches from every screen: over it, or in the field of the search page.
  const bar = useRef<HTMLElement>(null)
  const onSearch = pathname === '/add'
  const plainField = estInvite || onSearch
  const address = onSearch ? `/add${search}` : '/add'
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        if (!plainField) return setPalette(true)
        // At once: what is typed right after the shortcut must not fall on the page.
        bar.current?.querySelector('input')?.select()
        navigate(address, { replace: onSearch, state: { focus: Date.now() } satisfies SearchState })
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [navigate, address, onSearch, plainField])

  return (
    <>
      <header ref={bar} className="iozy-barre iozy-barre--eclatee max-lg:!hidden max-xl:gap-2!">
        {/* The brand stands apart, off the glass, like a seal. */}
        <div className="iozy-barre__marque shrink-0">
          <Brand />
        </div>
        {destinations.length > 0 && (
          <div className="iozy-barre__pilule shrink-0 bg-surface !px-1">
            <nav className="iozy-barre__nav" aria-label="Navigation principale">
              {destinations.map((item) => (
                <LienNav key={item.cle} item={item} active={item.activeWhen(pathname)} className="iozy-barre__lien iozy-teinte">
                  {item.label}
                </LienNav>
              ))}
            </nav>
          </div>
        )}
        <div className="iozy-barre__espace" />
        {plainField ? (
          <ChampRecherche className={FIELD} />
        ) : (
          <button type="button" aria-haspopup="dialog" aria-keyshortcuts="Control+K" onClick={() => setPalette(true)} className={`iozy-recherche bg-surface text-left ${FIELD}`}>
            <Search size={16} aria-hidden="true" className="shrink-0" />
            <span className="min-w-0 flex-1 truncate">Chercher ou ajouter</span>
          </button>
        )}
        <GlobalShortcuts />
      </header>
      {/* Outside the bar, which is not drawn under 1024 px. */}
      {palette && <Palette onFermer={() => setPalette(false)} />}
    </>
  )
}
