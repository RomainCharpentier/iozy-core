import type { ReactNode } from 'react'
import { AvatarCompte } from '@/common/components/AvatarCompte'
import { moisDe, nombreDe } from '@/common/lib/espacePartage'
import { worksCount } from '@/common/lib/profileParts'
import type { SharedSpaceDto } from '@/common/types/share'

/** Who: the photo, the name, and how much. It stays still while the parts change below it. */
export function ProfileHeader({
  pseudo,
  data,
  avatar,
  actions,
}: {
  pseudo: string
  data: SharedSpaceDto
  avatar: string | null
  actions?: ReactNode
}) {
  const works = worksCount(data)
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
    <header className="flex flex-col items-center pt-2 text-center sm:pt-4">
      <span className="flex h-28 w-28 shrink-0 items-center justify-center overflow-hidden rounded-full bg-surface font-display text-4xl font-bold text-textPrimary shadow-2xl sm:h-36 sm:w-36 sm:text-5xl">
        <AvatarCompte pseudo={pseudo} src={avatar} />
      </span>
      <h1
        className={`mt-4 max-w-full font-display leading-[0.95] font-bold tracking-[-0.045em] [overflow-wrap:anywhere] text-textPrimary ${
          long ? 'text-[clamp(32px,5vw,64px)]' : 'text-[clamp(48px,6vw,80px)]'
        }`}
      >
        {pseudo}
      </h1>
      {line && <p className="mt-3 text-base text-textDim first-letter:uppercase">{line}</p>}
      {actions && <div className="mt-5">{actions}</div>}
    </header>
  )
}
