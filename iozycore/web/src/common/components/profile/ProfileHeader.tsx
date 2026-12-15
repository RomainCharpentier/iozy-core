import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { AvatarCompte } from '@/common/components/AvatarCompte'
import { LienRetour } from '@/common/components/LienRetour'
import { moisDe, nombreDe } from '@/common/lib/espacePartage'
import { menuEntries, worksCount } from '@/common/lib/profileParts'
import type { SharedSpaceDto } from '@/common/types/share'

/**
 * Who, and where to go: the photo, the name, and the figures, which are the
 * menu of the page. Smaller once a part is open.
 */
export function ProfileHeader({
  pseudo,
  data,
  avatar,
  base,
  open,
  actions,
}: {
  pseudo: string
  data: SharedSpaceDto
  avatar: string | null
  base: string
  /** The key of the open part; null on the overview. */
  open: string | null
  actions?: ReactNode
}) {
  const works = worksCount(data)
  const entries = menuEntries(data, base)
  const line = [
    works > 0 && nombreDe(works, 'œuvre'),
    works > 0 && nombreDe(data.copies, 'exemplaire'),
    data.memberSince && `depuis ${moisDe(data.memberSince)}`,
  ]
    .filter(Boolean)
    .join(', ')
  // Up to 24 characters: the long ones step down rather than break in three.
  const long = pseudo.length > 12

  return (
    <header className={`flex flex-col items-center text-center ${open ? '' : 'pt-4 sm:pt-8'}`}>
      {open && (
        <div className="w-full">
          <LienRetour parDefaut={{ to: base, libelle: 'Profil' }} />
        </div>
      )}
      <span
        className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-surface font-display font-bold text-textPrimary shadow-2xl ${
          open ? 'h-20 w-20 text-2xl sm:h-24 sm:w-24' : 'h-32 w-32 text-5xl sm:h-48 sm:w-48 sm:text-7xl'
        }`}
      >
        <AvatarCompte pseudo={pseudo} src={avatar} />
      </span>
      <h1
        className={`mt-5 max-w-full font-display leading-[0.95] font-bold tracking-[-0.045em] [overflow-wrap:anywhere] text-textPrimary ${
          open ? 'text-[clamp(28px,4vw,44px)]' : long ? 'text-[clamp(32px,6vw,80px)]' : 'text-[clamp(56px,8vw,112px)]'
        }`}
      >
        {pseudo}
      </h1>
      {!open && line && <p className="mt-4 text-base text-textDim first-letter:uppercase">{line}</p>}
      {actions && <div className="mt-6">{actions}</div>}
      {/* A single entry would only repeat the page below it. */}
      {entries.length > 1 && (
        <nav
          aria-label="Parties du profil"
          className={`defilement-discret max-w-full min-w-[min(100%,56rem)] overflow-x-auto border-y border-lineStrong ${open ? 'mt-6' : 'mt-8'}`}
        >
          <ul className="grid auto-cols-[minmax(min-content,1fr)] grid-flow-col">
            {entries.map((entry) => {
              const current = entry.key === open
              return (
                <li key={entry.key} className="min-w-16 sm:min-w-28">
                  <Link
                    to={entry.to}
                    aria-current={current ? 'page' : undefined}
                    className={`flex h-full flex-col items-center gap-1 px-1 -outline-offset-2 transition-colors hover:bg-softBtn ${
                      open ? 'py-3' : 'py-4 sm:py-5'
                    } ${current ? 'bg-softBtn' : ''}`}
                  >
                    <span
                      className={`font-display leading-none font-bold tracking-[-0.03em] tabular-nums ${
                        open ? 'text-2xl sm:text-3xl' : 'text-3xl sm:text-5xl'
                      } text-textPrimary`}
                    >
                      {entry.count}
                    </span>{' '}
                    <span
                      className={`w-full text-mention leading-tight text-textPrimary sm:text-sm ${
                        current ? 'font-semibold' : ''
                      }`}
                    >
                      {entry.label}
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>
      )}
    </header>
  )
}
