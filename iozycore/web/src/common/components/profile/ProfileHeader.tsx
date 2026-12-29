import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { publicAvatarAddress } from '@/common/api/share'
import { AvatarCompte } from '@/common/components/AvatarCompte'
import { moisDe, nombreDe } from '@/common/lib/espacePartage'
import type { SharedSpaceDto } from '@/common/types/share'

/** Who: the photo, the name, the friends. It stays still while the parts change below it. */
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
  // The works are counted by the menu below.
  const line = [data.copies > 0 && nombreDe(data.copies, 'exemplaire'), data.memberSince && `depuis ${moisDe(data.memberSince)}`]
    .filter(Boolean)
    .join(', ')
  // Up to 24 characters: the long ones step down rather than break in three.
  const long = pseudo.length > 12

  return (
    <header className="flex flex-col items-center pt-4 text-center sm:pt-8">
      <span className="flex size-32 shrink-0 items-center justify-center overflow-hidden rounded-full bg-surface font-display text-5xl font-bold text-textPrimary shadow-2xl ring-6 ring-textPrimary sm:size-50 sm:text-7xl">
        <AvatarCompte pseudo={pseudo} src={avatar} />
      </span>
      <h1
        className={`mt-5 max-w-full font-display leading-none font-bold tracking-[-0.045em] [overflow-wrap:anywhere] text-textPrimary ${
          long ? 'text-[clamp(32px,5vw,64px)]' : 'text-[clamp(48px,6vw,84px)]'
        }`}
      >
        {pseudo}
      </h1>
      {line && <p className="mt-2.5 text-[1.0625rem] text-textDim first-letter:uppercase">{line}</p>}
      {data.friends.length > 0 && (
        <section aria-label="Amis" className="mt-3">
          <ul className="flex flex-wrap justify-center">
            {data.friends.map((friend) => (
              <li key={friend.pseudo} className="-mx-0.5">
                <Link
                  to={`/u/${encodeURIComponent(friend.pseudo)}`}
                  title={friend.pseudo}
                  aria-label={friend.pseudo}
                  className="iozy-teinte flex size-11 items-center justify-center overflow-hidden rounded-full bg-vive font-display font-bold text-encreVive ring-2 ring-background transition-transform hover:-translate-y-0.5 motion-reduce:transition-none"
                >
                  <AvatarCompte pseudo={friend.pseudo} src={publicAvatarAddress(friend.pseudo, friend.avatarVersion)} />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {actions && <div className="mt-5">{actions}</div>}
    </header>
  )
}
