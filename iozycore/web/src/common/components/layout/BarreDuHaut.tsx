import { useEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Brand } from './Brand'
import { ChampRecherche } from './ChampRecherche'
import { GlobalShortcuts } from './GlobalShortcuts'
import { LienNav } from './LienNav'
import { destinationsPour } from './navItems'
import { useAuth } from '@/common/hooks/useAuth'
import type { SearchState } from '@/common/lib/searchState'

/**
 * The top bar of the "plein cadre" redesign (lot 210), from 1024 px: it floats
 * at the top in three flat pieces, like the prototype
 * validated on 2026-12-29 - the capsule of the brand and the destinations, the
 * "Chercher ou ajouter" field, and the shortcuts with the avatar. The same
 * classes (charte `.iozy-barre`) draw the bar of IozyTest.
 *
 * <p>The destinations are NAV_ITEMS, the list the thumb bar reads too.
 */
export function BarreDuHaut() {
  const { pathname, search } = useLocation()
  const navigate = useNavigate()
  const { estInvite } = useAuth()
  const destinations = destinationsPour(estInvite)

  // Ctrl K (Cmd K on a Mac) searches from every screen; a search already there is kept.
  const bar = useRef<HTMLElement>(null)
  const onSearch = pathname === '/add'
  const address = onSearch ? `/add${search}` : '/add'
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        // At once: what is typed right after the shortcut must not fall on the page.
        bar.current?.querySelector('input')?.select()
        navigate(address, { replace: onSearch, state: { focus: Date.now() } satisfies SearchState })
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [navigate, address, onSearch])

  return (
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
      {/* It gives way first: at a fixed 300 px it pushed the profile off a 1,024 px screen.
          A page with its own large field shows only that one; Ctrl K still leads to this. */}
      <ChampRecherche className="max-w-[340px] min-w-0 flex-[99] cursor-text hover:bg-surface2 [body:has([data-champ-de-page])_&]:hidden" />
      <GlobalShortcuts />
    </header>
  )
}
