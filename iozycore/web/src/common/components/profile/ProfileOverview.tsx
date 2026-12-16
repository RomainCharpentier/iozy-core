import type { ReactNode } from 'react'
import { Pencil } from 'lucide-react'
import { Link } from 'react-router-dom'
import { AvatarCompte } from '@/common/components/AvatarCompte'
import { TexteCoupe } from '@/common/components/TexteCoupe'
import { publicAvatarAddress } from '@/common/api/share'
import { ALL, allParts, FAVORITES_MAX, RANKINGS, WISHES, worksCount, type ProfilePart } from '@/common/lib/profileParts'
import type { SharedSpaceDto } from '@/common/types/share'
import { CoverRows } from './CoverRows'
import { CategoryIndex } from './CategoryIndex'
import { FavoritesShelf } from './FavoritesShelf'
import { ProfileCover } from './ProfileCover'
import { ProfilePanel } from './ProfilePanel'
import { ProfileRankings } from './ProfileRankings'

/** Up to this many works of one category, they are the page: large, in its middle. */
const FEW = 10

/** What the menu opened: everything at a glance, or one part alone, whole. */
export interface Opened {
  key: string
  /** Which ranking, when the rankings are open. */
  ranking: number
}

export function ProfileOverview({
  data,
  parts,
  open,
  onOpen,
  linked,
  onChooseFavorites,
  wishCaption,
}: {
  data: SharedSpaceDto
  parts: ProfilePart[]
  open: Opened
  onOpen: (key: string, ranking?: number) => void
  linked: boolean
  onChooseFavorites?: () => void
  wishCaption?: (entityId: string) => ReactNode
}) {
  const works = worksCount(data)
  const all = open.key === ALL
  const few = data.favorites.length === 0 && data.collection.length === 1 && works <= FEW
  const rows = [
    { title: 'En ce moment', works: data.now },
    // The newest of a collection they cover whole would only repeat it.
    { title: 'Derniers ajouts', works: works > data.recent.length ? data.recent : [] },
  ].filter((r) => r.works.length > 0)

  return (
    <>
      {all && data.favorites.length > 0 && (
        <Section title="Favoris" action={onChooseFavorites && <ChooseButton onClick={onChooseFavorites} />}>
          <FavoritesShelf works={data.favorites.slice(0, FAVORITES_MAX)} linked={linked} />
        </Section>
      )}

      {few && all && (
        <ul aria-label={data.collection[0].label} className="flex flex-wrap justify-center gap-4">
          {data.collection[0].items.map((work) => (
            <li key={work.entityId} className="h-44 sm:h-60">
              <ProfileCover work={work} linked={linked} className="h-full" imageClassName="h-full w-auto min-w-14 shadow-2xl" />
            </li>
          ))}
        </ul>
      )}

      {/* They share the rows and fill them: never a hole, whatever their number. */}
      <div className="isolate flex flex-wrap gap-4 empty:hidden">
        {allParts(parts).map((part) => {
          const whole = part.key === open.key
          if (!whole && (!all || !parts.includes(part) || (few && part === parts[0]))) return null
          const toggle = () => onOpen(whole ? ALL : part.key)
          if (part.key === RANKINGS) {
            return (
              <ProfilePanel key={part.key} part={part} open={whole} onToggle={toggle} wide>
                <ProfileRankings
                  lists={data.tierLists}
                  open={whole ? open.ranking : null}
                  linked={linked}
                  onOpen={(ranking) => onOpen(RANKINGS, ranking)}
                />
              </ProfilePanel>
            )
          }
          if (part.inside) {
            return (
              <ProfilePanel key={part.key} part={part} open={whole} onToggle={toggle} wide>
                <CategoryIndex categories={part.inside} onOpen={onOpen} />
              </ProfilePanel>
            )
          }
          return (
            <ProfilePanel key={part.key} part={part} open={whole} onToggle={toggle}>
              <CoverRows
                works={part.works}
                linked={linked}
                rows={2}
                whole={whole}
                flight={part.key}
                caption={part.key === WISHES ? wishCaption : undefined}
              />
            </ProfilePanel>
          )
        })}
      </div>

      {all && rows.length > 0 && (
        <div className={`grid gap-x-14 gap-y-8 ${rows.length > 1 ? '@3xl:grid-cols-2' : ''}`}>
          {rows.map((row) => (
            <Section key={row.title} title={row.title}>
              <CoverRows works={row.works} linked={linked} />
            </Section>
          ))}
        </div>
      )}

      {all && data.friends.length > 0 && (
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

function ChooseButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Choisir mes favoris"
      title="Choisir mes favoris"
      className="flex h-11 w-11 items-center justify-center rounded-full text-textPrimary transition-colors hover:bg-softBtn"
    >
      <Pencil size={16} aria-hidden="true" />
    </button>
  )
}

function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section aria-label={title} className="flex min-w-0 flex-col gap-2">
      <div className="flex min-h-11 items-center gap-1">
        <h2 className="font-display text-section font-bold tracking-[-0.02em] text-textPrimary">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  )
}
