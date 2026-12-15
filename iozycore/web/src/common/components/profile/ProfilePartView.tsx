import { Link } from 'react-router-dom'
import { TexteCoupe } from '@/common/components/TexteCoupe'
import { TierBadge } from '@/common/components/TierBadge'
import { lignesCollection } from '@/common/lib/espacePartage'
import { rankingEntries, type ProfilePart } from '@/common/lib/profileParts'
import type { SharedSpaceDto } from '@/common/types/share'
import { ProfileCover } from './ProfileCover'

/** One part of the profile, whole: every work of a category with what is owned of it, or one ranking. */
export function ProfilePartView({ part, data, base, linked }: { part: ProfilePart; data: SharedSpaceDto; base: string; linked: boolean }) {
  if (part.kind === 'works') {
    return (
      <section aria-labelledby="profil-partie">
        <h2 id="profil-partie" className="sr-only">
          {part.label}
        </h2>
        <ul className="flex flex-wrap gap-x-4 gap-y-7 sm:gap-x-5">
          {part.works.map((work) => (
            // As wide as its cover: the words under it never push it.
            <li key={work.entityId} className="flex w-min flex-col gap-2">
              <ProfileCover work={work} linked={linked} className="h-40 w-max sm:h-56" />
              <div className="w-0 min-w-full">
                <TexteCoupe as="p" texte={work.title} className="truncate text-sm font-semibold text-textPrimary" />
                {'ownedVolumeCount' in work &&
                  lignesCollection(work).map((line) => (
                    <TexteCoupe key={line} as="p" texte={line} className="truncate text-mention text-textDim" />
                  ))}
              </div>
            </li>
          ))}
        </ul>
      </section>
    )
  }

  const rankings = rankingEntries(data, base)
  return (
    <section aria-labelledby="profil-partie" className="flex flex-col gap-5">
      <h2 id="profil-partie" className="sr-only">
        {part.list.name}
      </h2>
      {rankings.length > 1 && (
        <nav aria-label="Classements" className="defilement-discret flex items-center gap-1 overflow-x-auto">
          {rankings.map((r, i) => (
            <Link
              key={r.key}
              to={r.to}
              aria-current={i === part.index ? 'page' : undefined}
              className={`inline-flex min-h-11 shrink-0 items-center rounded-full px-4 text-sm font-semibold whitespace-nowrap text-textPrimary transition-colors ${
                i === part.index ? 'bg-softBtn' : 'hover:bg-softBtn'
              }`}
            >
              {r.label}
            </Link>
          ))}
        </nav>
      )}
      <ol>
        {part.list.rows.map((row) => (
          <li key={row.rank} aria-label={`Rang ${row.rank}`} className="mb-1 flex min-h-24 gap-4 lg:min-h-31">
            <span className="w-14 shrink-0 lg:w-21">
              <TierBadge rank={row.rank} size="rangee" />
            </span>
            <ul className="flex min-w-0 flex-1 flex-wrap items-center gap-2.5 border-b border-line py-2">
              {row.works.map((work) => (
                <li key={work.entityId} className="h-20 lg:h-26">
                  <ProfileCover work={work} linked={linked} className="h-full" />
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
    </section>
  )
}
