import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { NavItem } from './navItems'

/**
 * One destination of the bars: a router link inside this app, a plain link to
 * another app of the site (each app has its own router and base path).
 *
 * <p>`Link` and not `NavLink`: NavLink recomputes `aria-current` from ITS
 * route match and would overwrite the one `activeWhen` decided.
 */
export function LienNav({
  item,
  active,
  className,
  compte,
  children,
}: {
  item: NavItem
  active: boolean
  className: string
  /** A count shown as a badge next to the label (A-21.3), read aloud with it. */
  compte?: number | null
  children: ReactNode
}) {
  const pastille = compte ? (
    <>
      <span aria-hidden="true" className="iozy-nav-compte">{compte}</span>
      <span className="sr-only">, {compte} sorti{compte > 1 ? 's' : ''} pas encore chez toi</span>
    </>
  ) : null
  if (item.href) {
    return (
      <a href={item.href} className={className}>
        {children}
        {pastille}
      </a>
    )
  }
  return (
    <Link to={item.to ?? '/'} state={item.state} aria-current={active ? 'page' : undefined} className={className}>
      {children}
      {pastille}
    </Link>
  )
}
