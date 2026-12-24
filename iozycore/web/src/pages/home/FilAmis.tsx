import { useQuery } from '@tanstack/react-query'
import { ChevronDown, ChevronLeft, Star } from 'lucide-react'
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

const TITLE = 'Chez tes amis'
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
    <div className="min-w-0 xl:w-[22rem] xl:shrink-0 2xl:w-[26rem]">
      <Bande titre={TITLE} lien={{ vers: '/friends', texte: 'Tout voir' }} pli={pli}>
        <FriendNews tiles={tiles} className="md:max-xl:grid-cols-2" />
      </Bande>
    </div>
  )
}

/** The news themselves, the newest first: in the column, and on their own page. */
export function FriendNews({ tiles, className = '' }: { tiles: ActivityTileDto[]; className?: string }) {
  const colors = friendColors(tiles)
  return (
    <ul className={`grid gap-1.5 ${className}`}>
      {tiles.map((tile) => (
        <li key={`${tile.who.pseudo}:${tile.entityId}`} className="min-w-0">
          <Link to={`/entity/${tile.entityId}`} className="flex h-full gap-4 rounded-xl bg-surface p-3 hover:bg-surface2">
            <span className="h-24 w-[4.5rem] shrink-0 overflow-hidden rounded-md" style={{ background: gradientFor(tile.title) }}>
              <Jaquette src={tile.coverImageUrl} className="h-full w-full object-cover" repli={null} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-2 text-sm text-textDim">
                <Face who={tile.who} color={colors.get(tile.who.pseudo)} />
                <span className="min-w-0 truncate">
                  <span className="font-semibold text-textPrimary">{tile.who.pseudo}</span>{' '}
                  {tile.kind === 'RATED' && tile.rating === null ? 'a commenté' : VERB[tile.kind]}
                </span>{' '}
                <time dateTime={tile.day} className="ml-auto shrink-0 text-xs">
                  {dayOf(tile.day)}
                </time>
              </span>{' '}
              <span className="mt-1.5 flex items-start justify-between gap-2">
                <span className="line-clamp-2 font-display text-lg leading-tight font-bold">{tile.title}</span>{' '}
                {tile.rating !== null && (
                  <span className="flex shrink-0 items-center gap-1 font-display font-bold text-warning">
                    <Star size={14} fill="currentColor" aria-hidden="true" />
                    {tile.rating} <span className="sr-only">sur 10</span>
                  </span>
                )}
              </span>{' '}
              {tile.comment && <span className="mt-1 line-clamp-3 text-sm">{tile.comment}</span>}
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
