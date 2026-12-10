import { House, Library, Share2, ShoppingBag, type LucideIcon } from 'lucide-react'
import { estReserveeAuxComptes } from '@/common/lib/accesInvite'

export interface NavItem {
  /** A stable key: two entries may point at the same screen for now. */
  cle: string
  /** A route of this app (router link), or… */
  to?: string
  /** …an address of another app of the site (plain link, full page load). */
  href?: string
  /** Router state passed with `to` (e.g. focus the sharing on the profile). */
  state?: Record<string, unknown>
  /** The full label, the one of the desktop bar. */
  label: string
  /** What the thumb bar displays - the same word when it fits. */
  labelCourt: string
  icon: LucideIcon
  /** The routes that light this entry. `NavLink` alone can only compare a prefix. */
  activeWhen: (pathname: string) => boolean
}

/**
 * The global destinations of the site - **a single list**, read by the top
 * bar and by the thumb bar.
 *
 * <h2>Four destinations</h2>
 * Accueil, Collection, Mes manques, Partager. "Mes manques" took the place of
 * "Sorties" and "À acheter", which spoke of the same things: what one wants,
 * on sale now (its Liste view) or coming (its Frise view, at `/releases`).
 * Searching and adding are not a tab: they live in the "Chercher ou ajouter"
 * field of the bar. IozyTest is reached by the app switcher.
 */
export const NAV_ITEMS: NavItem[] = [
  {
    cle: 'accueil',
    to: '/',
    label: 'Accueil',
    labelCourt: 'Accueil',
    icon: House,
    activeWhen: (p) => p === '/',
  },
  {
    cle: 'collection',
    to: '/collection',
    label: 'Collection',
    labelCourt: 'Collection',
    icon: Library,
    activeWhen: (p) => p === '/collection' || p.startsWith('/collection/') || p.startsWith('/entity/'),
  },
  {
    cle: 'acheter',
    to: '/to-buy',
    label: 'Mes manques',
    labelCourt: 'Manques',
    icon: ShoppingBag,
    // The listing analysis opens in a side panel of the page and keeps its own
    // address; `/releases` is the old Sorties page, now the Frise view.
    activeWhen: (p) => p.startsWith('/to-buy') || p.startsWith('/purchase-analysis') || p.startsWith('/releases'),
  },
  {
    cle: 'partager',
    // Its own page since lot 217.
    to: '/share',
    label: 'Partager',
    labelCourt: 'Partager',
    icon: Share2,
    activeWhen: (p) => p === '/share' || p.startsWith('/share/'),
  },
]

/**
 * The destinations one bar shows, read by both bars.
 *
 * <p>During a visit without an account, only the destinations that do not
 * need an account remain (see lib/accesInvite): a tab that bounces back
 * informs nobody. The other app stays, it has no account wall.
 */
export function destinationsPour(estInvite: boolean): NavItem[] {
  if (!estInvite) return NAV_ITEMS
  return NAV_ITEMS.filter((item) => !item.to || !estReserveeAuxComptes(item.to))
}
