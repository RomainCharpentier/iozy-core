import { Fragment, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Search } from 'lucide-react'
import { ChampRecherche } from './ChampRecherche'
import { LienNav } from './LienNav'
import { Palette } from './Palette'
import { destinationsPour } from './navItems'
import { useAuth } from '@/common/hooks/useAuth'
import { useModalA11y } from '@/common/hooks/useModalA11y'

/** The central button comes after the first two destinations. */
const POSITION_CENTRALE = 2

/**
 * The thumb bar (under 1024 px, see AppShell.NAV_BREAKPOINT_PX): a capsule
 * of glass at the bottom of the screen with the same destinations as the top
 * bar (one list, navItems), and the search, which opens the palette full
 * screen (N-13; a visitor gets the plain field as a sheet over the bar). The
 * search is the filled button in the middle (A-23). Each target is at least 52 px high.
 */
export function BarreOnglets() {
  const { pathname } = useLocation()
  const { estInvite } = useAuth()
  // IozyTest, the other app, has its button in the top of the screen on a phone:
  // six tabs fit the thumb, seven do not.
  const destinations = destinationsPour(estInvite)
  const [recherche, setRecherche] = useState(false)
  // A visitor keeps the plain field: the palette searches a collection they do not have.
  const feuille = useModalA11y<HTMLDivElement>(recherche && estInvite, () => setRecherche(false))

  const boutonCentral = (
    <div className="flex flex-1 items-center justify-center">
      <button
        type="button"
        onClick={() => setRecherche(true)}
        aria-expanded={recherche}
        aria-label="Chercher"
        className="iozy-teinte flex h-14 w-14 items-center justify-center rounded-full bg-vive text-encreVive"
      >
        <Search size={22} strokeWidth={2.15} aria-hidden="true" />
      </button>
    </div>
  )

  return (
    <>
      <nav aria-label="Navigation principale" className="iozy-verre iozy-onglets iozy-teinte lg:!hidden">
        {destinations.map((item, index) => {
          const Icone = item.icon
          const active = item.activeWhen(pathname)
          return (
            <Fragment key={item.cle}>
              {/* A-23: the search is the central button, the one filled target of the capsule. */}
              {!estInvite && index === POSITION_CENTRALE && boutonCentral}
              <LienNav item={item} active={active} className="iozy-onglets__onglet iozy-teinte">
                <Icone size={20} strokeWidth={active ? 2.15 : 1.75} aria-hidden="true" />
                <span>{item.labelCourt}</span>
              </LienNav>
            </Fragment>
          )
        })}
        {estInvite && (
          <button
            type="button"
            onClick={() => setRecherche(true)}
            aria-expanded={recherche}
            className="iozy-onglets__onglet"
          >
            <Search size={20} strokeWidth={1.75} aria-hidden="true" />
            <span>Chercher</span>
          </button>
        )}
      </nav>

      {recherche && !estInvite && <Palette onFermer={() => setRecherche(false)} />}
      {recherche && estInvite && (
        <>
          <div className="voile-entree fixed inset-0 z-40 bg-scrim lg:hidden" onClick={() => setRecherche(false)} />
          <div
            ref={feuille}
            role="dialog"
            aria-modal="true"
            aria-label="Chercher ou ajouter"
            className="iozy-verre iozy-verre--fort feuille-entree fixed inset-x-3 bottom-[max(12px,env(safe-area-inset-bottom))] z-50 rounded-[26px] p-3 lg:hidden"
          >
            <ChampRecherche autoFocus className="w-full" surSoumission={() => setRecherche(false)} />
          </div>
        </>
      )}
    </>
  )
}
