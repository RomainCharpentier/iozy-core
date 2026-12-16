import { useQuery } from '@tanstack/react-query'
import { Check, Lock, MessageSquare, Plus, Star, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { getFriendsActivity } from '@/common/api/friends'
import { getActivitySharing, myAvatarAddress, publicAvatarAddress } from '@/common/api/share'
import { AvatarCompte } from '@/common/components/AvatarCompte'
import { Jaquette } from '@/common/components/Jaquette'
import { useAmis } from '@/common/hooks/useAmis'
import { queryKeys } from '@/common/lib/queryKeys'
import type { ActivityTileDto } from '@/common/types/share'
import { friendColors, layWall } from './mur'

const DAY = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', timeZone: 'UTC' })
const VERB = { ADDED: 'ajouté', RATED: 'noté', FINISHED: 'terminé' }

/**
 * The wall (owner, 2026-12-16): what the account and its friends added, rated
 * or finished, as covers. A comment its author opened, or a finished work, takes
 * four places when they fit; the face says who. A friend is here only after opening their activity (Réglages).
 */
export function MurActivite({ actif }: { actif: boolean }) {
  // Changed from any screen, and by others: read again at each visit.
  const activity = useQuery({ queryKey: queryKeys.friendsActivity, queryFn: getFriendsActivity, enabled: actif, staleTime: 0 })
  const { amis } = useAmis(actif)
  const hasFriends = (amis.data?.friends.length ?? 0) > 0
  const sharing = useQuery({ queryKey: queryKeys.activitySharing, queryFn: getActivitySharing, enabled: actif && hasFriends })
  const placed = layWall(activity.data ?? [])
  const tiles = placed.map(({ tile }) => tile)
  if (!activity.isError && tiles.length === 0) return null

  const colors = friendColors(tiles)
  const title = tiles.some((tile) => !tile.mine) ? 'Chez toi et tes amis' : 'Chez toi'
  return (
    <section aria-label={title} className="@container min-w-0">
      <div className="mb-3 flex min-h-11 items-center gap-3">
        <h2 className="font-display text-bloc font-bold tracking-[-0.03em] text-textPrimary">{title}</h2>
        {hasFriends && sharing.data && (
          <Link
            to="/settings"
            aria-label={sharing.data.shared ? 'Mon activité : vue par mes amis' : 'Mon activité : juste moi'}
            className="ml-auto inline-flex min-h-11 items-center gap-2 text-sm text-textDim hover:text-textPrimary"
          >
            {sharing.data.shared ? <Users size={16} aria-hidden="true" /> : <Lock size={16} aria-hidden="true" />}
            {sharing.data.shared ? 'Mes amis' : 'Juste moi'}
          </Link>
        )}
      </div>
      {activity.isError && tiles.length === 0 && (
        <p role="status" className="text-sm text-textDim">
          L’activité n’a pas pu être chargée.
        </p>
      )}
      {/* The rows follow the width of the page: a small tile is 3 by 4, a big one two by two. */}
      <ul className="grid auto-rows-[calc((100cqw-(var(--cols)-1)*var(--gap))/var(--cols)*4/3)] grid-flow-dense grid-cols-[repeat(var(--cols),minmax(0,1fr))] gap-(--gap) [--cols:4] [--gap:0.5rem] lg:[--cols:8] lg:[--gap:0.75rem]">
        {placed.map(({ tile, big }) => (
          <Tile key={`${tile.who.pseudo}:${tile.entityId}`} tile={tile} big={big} color={colors.get(tile.who.pseudo)} />
        ))}
      </ul>
    </section>
  )
}

function Tile({ tile, big, color }: { tile: ActivityTileDto; big: boolean; color: string | undefined }) {
  const { pseudo, avatarVersion } = tile.who
  const label = [
    `${tile.title}, ${tile.kind === 'RATED' && tile.rating === null ? 'commenté' : VERB[tile.kind]} par ${tile.mine ? 'toi' : pseudo}`,
    tile.rating !== null && `${tile.rating} sur 10`,
    tile.comment && `« ${tile.comment} »`,
    DAY.format(new Date(tile.day)),
  ]
    .filter(Boolean)
    .join(', ')
  const badge = `flex items-center justify-center rounded-full shadow-md ${big ? 'h-9 min-w-9 px-2 text-base lg:h-11 lg:min-w-11 lg:px-3 lg:text-xl' : 'h-6 min-w-6 px-1.5 text-xs lg:h-7 lg:min-w-7 lg:text-sm'}`
  const icon = big ? 'size-5 lg:size-6' : 'size-3 lg:size-3.5'
  return (
    <li className={big ? 'col-span-2 row-span-2' : ''}>
      <Link to={`/entity/${tile.entityId}`} aria-label={label} title={label} className="relative block h-full overflow-hidden rounded-lg bg-surface">
        <Jaquette
          src={tile.coverImageUrl}
          className="h-full w-full object-cover"
          repli={<span className="flex h-full items-center justify-center p-2 text-center text-xs font-semibold text-textDim">{tile.title}</span>}
        />
        <span
          // The palette is calibrated against the surface, in both themes.
          style={color ? { background: color, color: 'var(--color-surface)' } : undefined}
          className={`iozy-teinte absolute top-1.5 left-1.5 flex items-center justify-center overflow-hidden rounded-full bg-vive font-display font-bold text-encreVive shadow-md ring-2 ring-surface ${big ? 'size-9 text-sm lg:size-11 lg:text-base' : 'size-6 text-[0.625rem] lg:size-[1.875rem] lg:text-xs'}`}
        >
          <AvatarCompte pseudo={pseudo} src={tile.mine ? myAvatarAddress(avatarVersion) : publicAvatarAddress(pseudo, avatarVersion)} />
        </span>
        {tile.comment && !big && (
          <span className={`${badge} absolute top-1.5 right-1.5 bg-surface text-textPrimary`}>
            <MessageSquare className={icon} fill="currentColor" aria-hidden="true" />
          </span>
        )}
        <span className="absolute inset-x-1.5 bottom-1.5 flex flex-wrap justify-end gap-1">
          {tile.rating !== null && (
            <span className={`${badge} gap-1 bg-surface font-display font-bold text-warning`}>
              <Star className={icon} fill="currentColor" aria-hidden="true" />
              {tile.rating}
            </span>
          )}
          {tile.kind === 'FINISHED' && (
            <span className={`${badge} bg-vive text-encreVive`}>
              <Check className={icon} strokeWidth={3} aria-hidden="true" />
            </span>
          )}
          {tile.kind === 'ADDED' && (
            <span className={`${badge} bg-surface text-textPrimary`}>
              <Plus className={icon} strokeWidth={3} aria-hidden="true" />
            </span>
          )}
          {tile.comment && big && (
            <span className="w-full rounded-md bg-surface px-2 py-1.5 text-xs text-textPrimary shadow-md lg:px-3 lg:py-2 lg:text-sm">
              <span className="line-clamp-3">{tile.comment}</span>
            </span>
          )}
        </span>
      </Link>
    </li>
  )
}
