import { useQuery } from '@tanstack/react-query'
import { ChevronDown, ChevronLeft } from 'lucide-react'
import { Fragment } from 'react'
import { Link } from 'react-router-dom'
import { getFriendsActivity } from '@/common/api/friends'
import { publicAvatarAddress } from '@/common/api/share'
import { AvatarCompte } from '@/common/components/AvatarCompte'
import { Jaquette } from '@/common/components/Jaquette'
import { colorVarFor, UNIVERSE_PALETTE } from '@/common/lib/entityTypeVisuals'
import { queryKeys } from '@/common/lib/queryKeys'
import { gradientFor } from '@/common/theme/gradient'
import type { ActivityTileDto, FriendDto } from '@/common/types/share'
import { Bande } from './Bande'
import { usePli } from './usePli'

const TITLE = 'Tes amis'
const VERB = { ADDED: 'a ajouté', RATED: 'a noté', FINISHED: 'a terminé' }

/** "14 déc.", with its year when it is not this one. */
function dayOf(iso: string): string {
  const year = Number(iso.slice(0, 4)) === new Date().getFullYear() ? undefined : 'numeric'
  return new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year, timeZone: 'UTC' })
}

/** One colour per friend, so that a face without a photo is told apart. */
function friendColors(tiles: ActivityTileDto[]): Map<string, string> {
  const pseudos = [...new Set(tiles.map((tile) => tile.who.pseudo))].sort()
  return new Map(pseudos.map((pseudo, i) => [pseudo, colorVarFor(UNIVERSE_PALETTE[i % UNIVERSE_PALETTE.length].key)]))
}

/**
 * The column of the friends (owner, 2026-12-16): who did what and when, in
 * words, beside what is mine and never in it. Folded, it is a thin strip with
 * their faces, and the page takes its room. Absent while no friend shows anything.
 */
export function FilAmis({ actif }: { actif: boolean }) {
  // Changed by others: read again at each visit.
  const news = useQuery({ queryKey: queryKeys.friendsActivity, queryFn: () => getFriendsActivity(), enabled: actif, staleTime: 0 })
  const pli = usePli(TITLE)
  const [plie, basculer] = pli
  const tiles = news.data ?? []
  if (tiles.length === 0) {
    if (!news.isError) return null
    return (
      <p role="status" className="text-sm text-textDim xl:w-[22rem]">
        L’activité de tes amis n’a pas pu être chargée.
      </p>
    )
  }
  const colors = friendColors(tiles)
  if (plie) {
    const faces = [...new Map(tiles.map((tile) => [tile.who.pseudo, tile.who])).values()].slice(0, 5)
    return (
      <section aria-label={TITLE} className="xl:shrink-0">
        <h2 className="font-display text-bloc font-bold tracking-[-0.03em] text-textPrimary">
          <button
            type="button"
            aria-expanded={false}
            onClick={basculer}
            className="flex min-h-11 items-center gap-2 text-left xl:w-14 xl:flex-col xl:gap-4 xl:rounded-xl xl:bg-surface xl:py-4 xl:hover:bg-surface2"
          >
            <ChevronLeft size={20} aria-hidden="true" className="text-textDim max-xl:hidden" />
            <span className="xl:text-lg xl:tracking-normal xl:[writing-mode:vertical-rl]">{TITLE}</span>
            <ChevronDown size={20} aria-hidden="true" className="-rotate-90 text-textDim xl:hidden" />
            <span aria-hidden="true" className="flex gap-1.5 xl:flex-col">
              {faces.map((who) => (
                <Face key={who.pseudo} who={who} color={colors.get(who.pseudo)} />
              ))}
            </span>
          </button>
        </h2>
      </section>
    )
  }
  return (
    <div className="min-w-0 xl:w-[20.625rem] xl:shrink-0">
      <Bande titre={TITLE} lien={{ vers: '/friends', texte: 'Tout voir' }} pli={pli}>
        <FriendNews tiles={tiles} className="md:max-xl:grid-cols-2" />
      </Bande>
    </div>
  )
}

/** The news by work, the newest first: what each friend did with it, and thought of it. */
export function FriendNews({ tiles, className = '' }: { tiles: ActivityTileDto[]; className?: string }) {
  const colors = friendColors(tiles)
  const byWork = new Map<string, ActivityTileDto[]>()
  for (const tile of tiles) byWork.set(tile.entityId, [...(byWork.get(tile.entityId) ?? []), tile])
  const works = [...byWork.values()]
  return (
    <ul className={`grid gap-x-10 ${className}`}>
      {works.map((news) => (
        <li key={news[0].entityId} className="min-w-0 border-t border-line">
          <Link to={`/entity/${news[0].entityId}`} className="group grid grid-cols-[3.375rem_minmax(0,1fr)] gap-3.5 py-4">
            <span className="h-[4.75rem] overflow-hidden rounded-md" style={{ background: gradientFor(news[0].title) }}>
              <Jaquette src={news[0].coverImageUrl} className="h-full w-full object-cover" repli={null} />
            </span>{' '}
            <span className="min-w-0">
              <span className="line-clamp-2 leading-tight font-semibold group-hover:underline">{news[0].title}</span>
              {/* The spaces keep the words apart for a screen reader. */}
              {news.map((tile) => (
                <Fragment key={tile.who.pseudo}>
                {' '}
                <span className="mt-2 block">
                  <span className="flex items-center gap-2 text-[0.9375rem] text-textDim">
                    <Face who={tile.who} color={colors.get(tile.who.pseudo)} />
                    <span className="min-w-0 truncate">
                      {tile.who.pseudo} {tile.kind === 'RATED' && tile.rating === null ? 'a commenté' : VERB[tile.kind]} · <time dateTime={tile.day}>{dayOf(tile.day)}</time>
                    </span>{' '}
                    {tile.rating !== null && (
                      <span className="ml-auto shrink-0 font-display text-[1.375rem] leading-none font-bold text-accentText">
                        {tile.rating} <span className="sr-only">sur 10</span>
                      </span>
                    )}
                  </span>{' '}
                  {tile.comment && <span className="mt-0.5 line-clamp-3">{tile.comment}</span>}
                </span>
                </Fragment>
              ))}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}

function Face({ who, color }: { who: FriendDto; color: string | undefined }) {
  return (
    <span
      aria-hidden="true"
      // The palette is calibrated against the surface, in both themes.
      style={{ background: color, color: 'var(--color-surface)' }}
      className="iozy-teinte flex size-7 shrink-0 items-center justify-center overflow-hidden rounded-full font-display text-xs font-bold tracking-normal"
    >
      <AvatarCompte pseudo={who.pseudo} src={publicAvatarAddress(who.pseudo, who.avatarVersion)} />
    </span>
  )
}
