import type { ReactNode } from 'react'
import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { AvatarCompte } from '@/common/components/AvatarCompte'
import { TexteCoupe } from '@/common/components/TexteCoupe'
import { TierBadge } from '@/common/components/TierBadge'
import { publicAvatarAddress } from '@/common/api/share'
import { rankingEntries, universeEntries, worksCount } from '@/common/lib/profileParts'
import type { SharedSpaceDto } from '@/common/types/share'
import { CoverRows } from './CoverRows'
import { FavoritesShelf } from './FavoritesShelf'
import { ProfileCover } from './ProfileCover'

const FAVORITES_SHOWN = 10
/** Up to this many works of one category, they are the page: large, in its middle. */
const FEW = 10

/** The profile at a glance: a taste of each part, whose title opens it whole. */
export function ProfileOverview({ data, base, linked }: { data: SharedSpaceDto; base: string; linked: boolean }) {
  const works = worksCount(data)
  const few = data.favorites.length === 0 && data.collection.length === 1 && works <= FEW
  const universes = universeEntries(data, base)
  const rankings = rankingEntries(data, base)
  const rows = [
    { title: 'En ce moment', works: data.now },
    // The newest of a collection they cover whole would only repeat it.
    { title: 'Derniers ajouts', works: works > data.recent.length ? data.recent : [] },
    { title: 'Envies', works: data.wishlist, to: `${base}/envies` },
  ].filter((r) => r.works.length > 0)

  return (
    <>
      {data.favorites.length > 0 && (
        <Section title="Favoris" to={data.favorites.length > FAVORITES_SHOWN ? `${base}/favoris` : undefined}>
          <FavoritesShelf works={data.favorites.slice(0, FAVORITES_SHOWN)} linked={linked} />
        </Section>
      )}

      {few ? (
        <ul aria-label={data.collection[0].label} className="flex flex-wrap justify-center gap-4">
          {data.collection[0].items.map((work) => (
            <li key={work.entityId} className="h-44 sm:h-72">
              <ProfileCover work={work} linked={linked} className="h-full" imageClassName="h-full w-auto min-w-14 shadow-2xl" />
            </li>
          ))}
        </ul>
      ) : (
        data.collection.length > 0 && (
          <div className={`grid gap-x-14 gap-y-9 ${columns(data.collection.length)}`}>
            {data.collection.map((universe, i) => (
              <Section key={universes[i].key} title={universe.label} count={universe.items.length} to={universes[i].to}>
                <CoverRows works={universe.items} linked={linked} rows={2} />
              </Section>
            ))}
          </div>
        )
      )}

      {rankings.length > 0 && (
        <Section title="Classements" count={rankings.length} to={`${base}/classements`}>
          <ul className="defilement-discret -mr-4 flex gap-6 overflow-x-auto pr-4 sm:mr-0 sm:grid sm:grid-cols-[repeat(auto-fill,minmax(240px,1fr))] sm:gap-x-8 sm:overflow-visible sm:pr-0">
            {data.tierLists.map((list, i) => (
              <li key={rankings[i].key} className="w-52 min-w-0 shrink-0 sm:w-auto">
                {/* Small here, whole behind: the ranking opens, not its covers. */}
                <Link
                  to={rankings[i].to}
                  aria-label={`Classement ${list.name}`}
                  className="block h-full border-t border-lineStrong pt-3 transition-opacity hover:opacity-85"
                >
                  <TexteCoupe as="span" texte={list.name} className="mb-3 block truncate text-base font-semibold text-textPrimary" />
                  <span className="flex flex-col gap-1">
                    {list.rows.slice(0, 3).map((row) => (
                      <span key={row.rank} className="flex h-11 items-center gap-1 overflow-hidden">
                        <TierBadge rank={row.rank} size="compact" className="!h-11 !w-7 !rounded" />
                        {row.works.slice(0, 8).map((work) => (
                          <ProfileCover
                            key={work.entityId}
                            work={work}
                            linked={false}
                            className="h-11 shrink-0"
                            imageClassName="h-full w-auto min-w-7"
                          />
                        ))}
                      </span>
                    ))}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {rows.length > 0 && (
        <div className={`grid gap-x-14 gap-y-9 ${columns(rows.length)}`}>
          {rows.map((row) => (
            <Section key={row.title} title={row.title} to={row.to}>
              <CoverRows works={row.works} linked={linked} />
            </Section>
          ))}
        </div>
      )}

      {data.friends.length > 0 && (
        <Section title="Amis">
          <ul className="flex flex-wrap gap-5">
            {data.friends.map((friend) => (
              <li key={friend.pseudo}>
                <Link
                  to={`/u/${encodeURIComponent(friend.pseudo)}`}
                  className="flex w-24 flex-col items-center gap-2 transition-opacity hover:opacity-85"
                >
                  <span className="iozy-teinte flex h-16 w-16 items-center justify-center overflow-hidden rounded-full bg-vive font-display text-lg font-bold text-encreVive">
                    <AvatarCompte pseudo={friend.pseudo} src={publicAvatarAddress(friend.pseudo, friend.avatarVersion)} />
                  </span>
                  <TexteCoupe
                    as="span"
                    texte={friend.pseudo}
                    className="w-full truncate text-center text-sm font-semibold text-textPrimary"
                  />
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      )}
    </>
  )
}

function columns(n: number): string {
  return n === 1 ? '' : n === 2 ? '@3xl:grid-cols-2' : '@4xl:grid-cols-3'
}

/** A title that opens its part, when it has one. */
function Section({ title, count, to, children }: { title: string; count?: number; to?: string; children: ReactNode }) {
  const name = (
    <span>
      {title} {count !== undefined && <span className="ml-0.5 font-body text-sm font-normal text-textDim">{count}</span>}
    </span>
  )
  return (
    <section aria-label={title} className="flex min-w-0 flex-col gap-2">
      <h2 className="font-display text-section font-bold tracking-[-0.02em] text-textPrimary">
        {to ? (
          <Link to={to} className="group flex min-h-11 items-center justify-between gap-3">
            {name}
            <ChevronRight
              size={18}
              aria-hidden="true"
              className="shrink-0 text-textDim transition-transform group-hover:translate-x-1 motion-reduce:transition-none"
            />
          </Link>
        ) : (
          <span className="flex min-h-11 items-center">{name}</span>
        )}
      </h2>
      {children}
    </section>
  )
}
