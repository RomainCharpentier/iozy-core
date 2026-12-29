import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Search } from 'lucide-react'
import { Brand } from './Brand'
import { ChampRecherche } from './ChampRecherche'
import { GlobalShortcuts } from './GlobalShortcuts'
import { LienNav } from './LienNav'
import { Palette } from './Palette'
import { destinationsPour } from './navItems'
import { useAuth } from '@/common/hooks/useAuth'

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
  const { pathname } = useLocation()
  const { estInvite } = useAuth()
  const destinations = destinationsPour(estInvite)
  const [palette, setPalette] = useState(false)

  // Ctrl K (Cmd K on a Mac) opens the palette from every screen (N-13).
  useEffect(() => {
    if (estInvite) return
    const surTouche = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setPalette(true)
      }
    }
    window.addEventListener('keydown', surTouche)
    return () => window.removeEventListener('keydown', surTouche)
  }, [estInvite])

  return (
    <header className="iozy-barre iozy-barre--eclatee max-lg:!hidden max-xl:gap-2!">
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
      {estInvite ? (
        <ChampRecherche />
      ) : (
        <button
          type="button"
          aria-haspopup="dialog"
          aria-keyshortcuts="Control+K"
          onClick={() => setPalette(true)}
          // It gives way first: at a fixed 300 px it pushed the profile off a 1,024 px screen.
          // A page with its own large field shows only that one; Ctrl K still opens this.
          className="iozy-recherche min-w-0 max-w-[420px] flex-[99] cursor-text bg-surface text-left hover:bg-surface2 [body:has([data-champ-de-page])_&]:hidden"
        >
          <Search size={18} aria-hidden="true" className="shrink-0" />
          <span className="min-w-0 flex-1 truncate max-xl:text-sm">Chercher ou ajouter</span>
        </button>
      )}
      {palette && <Palette onFermer={() => setPalette(false)} />}
      <GlobalShortcuts />
    </header>
  )
}
