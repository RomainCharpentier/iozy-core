import { Fragment } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Search } from 'lucide-react'
import { LienNav } from './LienNav'
import { destinationsPour } from './navItems'
import { useAuth } from '@/common/hooks/useAuth'
import type { SearchState } from '@/common/lib/searchState'

/** The central button comes after the first two destinations. */
const POSITION_CENTRALE = 2

/**
 * The thumb bar (under 1024 px, see AppShell.NAV_BREAKPOINT_PX): a capsule
 * of glass at the bottom of the screen with the same destinations as the top
 * bar (one list, navItems), and the search, whose page has its own field. The
 * search is the filled button in the middle (A-23). Each target is at least 52 px high.
 */
export function BarreOnglets() {
  const { pathname } = useLocation()
  const { estInvite } = useAuth()
  // IozyTest, the other app, has its button in the top of the screen on a phone:
  // six tabs fit the thumb, seven do not.
  const destinations = destinationsPour(estInvite)
  const navigate = useNavigate()
  const onSearch = pathname === '/add'
  const search = () => navigate('/add', { replace: onSearch, state: { focus: Date.now() } satisfies SearchState })

  const boutonCentral = (
    <div className="flex flex-1 items-center justify-center">
      <button
        type="button"
        onClick={search}
        aria-current={onSearch ? 'page' : undefined}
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
            onClick={search}
            aria-current={onSearch ? 'page' : undefined}
            className="iozy-onglets__onglet"
          >
            <Search size={20} strokeWidth={1.75} aria-hidden="true" />
            <span>Chercher</span>
          </button>
        )}
      </nav>
    </>
  )
}
