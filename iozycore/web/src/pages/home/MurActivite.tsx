import type { ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Check, Lock, MessageSquare, Plus, Star, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { getFriendsActivity } from '@/common/api/friends'
import { getActivitySharing, publicAvatarAddress } from '@/common/api/share'
import { AvatarCompte } from '@/common/components/AvatarCompte'
import { Jaquette } from '@/common/components/Jaquette'
import { useAmis } from '@/common/hooks/useAmis'
import { queryKeys } from '@/common/lib/queryKeys'
import type { ActivityTileDto } from '@/common/types/share'
import { Bande } from './Bande'
import { friendColors, layWall } from './mur'

const VERB = { ADDED: 'Ajouté à la collection', RATED: 'Noté', FINISHED: 'Terminé' }

/** "14 décembre", with its year when it is not this one. */
function dayOf(iso: string): string {
  const year = Number(iso.slice(0, 4)) === new Date().getFullYear() ? undefined : 'numeric'
  return new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year, timeZone: 'UTC' })
}

/**
 * A wall (owner, 2026-12-16): what the account, or its friends, added, rated or
 * finished, as covers. Two walls and never one: mixed, nobody could tell whose
 * things these were. A comment its author opened, or a finished work, takes four
 * places when they fit; on the wall of the friends a face says who. A friend is
 * there only after opening their activity (Réglages).
 */
export function MurActivite({
  actif,
  amis: desAmis = false,
  total = null,
  repli = null,
}: {
  actif: boolean
  amis?: boolean
  /** How many things I own, and my last covers: what my part shows when nothing happened lately. */
  total?: number | null
  repli?: ReactNode
}) {
  // Changed from any screen, and by others: read again at each visit.
  const activity = useQuery({ queryKey: queryKeys.friendsActivity, queryFn: getFriendsActivity, enabled: actif, staleTime: 0 })
  const { amis } = useAmis(actif)
  const hasFriends = (amis.data?.friends.length ?? 0) > 0
  const sharing = useQuery({ queryKey: queryKeys.activitySharing, queryFn: getActivitySharing, enabled: actif && hasFriends && !desAmis })
  const placed = layWall((activity.data ?? []).filter((tile) => tile.mine !== desAmis))
  const colors = friendColors(placed.map(({ tile }) => tile))
  const wall = placed.length > 0 && (
    <div className="@container">
      {/* The rows follow the width of the page: a small tile is 3 by 4, a big one two by two. */}
      <ul className="grid auto-rows-[calc((100cqw-(var(--cols)-1)*var(--gap))/var(--cols)*4/3)] grid-flow-dense grid-cols-[repeat(var(--cols),minmax(0,1fr))] gap-(--gap) [--cols:4] [--gap:0.5rem] lg:[--cols:8] lg:[--gap:0.75rem]">
        {placed.map(({ tile, big }) => (
          <Tile key={`${tile.who.pseudo}:${tile.entityId}`} tile={tile} big={big} color={colors.get(tile.who.pseudo)} />
        ))}
      </ul>
    </div>
  )

  if (desAmis) return wall && <Bande titre="Chez tes amis">{wall}</Bande>
  if (!wall && !repli && !activity.isError) return null
  return (
    <Bande
      titre="Ta collection"
      detail={total != null && `${total} ${total > 1 ? 'objets' : 'objet'}`}
      lien={{ vers: '/collection', texte: 'Tout voir' }}
      action={
        sharing.data && (
          <Link
            to="/settings"
            aria-label={sharing.data.shared ? 'Mon activité : vue par mes amis' : 'Mon activité : juste moi'}
            className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 text-sm text-textDim hover:text-textPrimary"
          >
            {sharing.data.shared ? <Users size={16} aria-hidden="true" /> : <Lock size={16} aria-hidden="true" />}
            <span className="max-sm:hidden">{sharing.data.shared ? 'Mes amis' : 'Juste moi'}</span>
          </Link>
        )
      }
    >
      {activity.isError && !wall && (
        <p role="status" className="mb-3 text-sm text-textDim">
          L’activité n’a pas pu être chargée.
        </p>
      )}
      {/* Not while the wall is on its way: one would jump into the other. */}
      {wall || (!activity.isLoading && repli)}
    </Bande>
  )
}

function Tile({ tile, big, color }: { tile: ActivityTileDto; big: boolean; color: string | undefined }) {
  const { pseudo, avatarVersion } = tile.who
  const action = tile.kind === 'RATED' && tile.rating === null ? 'Commenté' : VERB[tile.kind]
  const day = dayOf(tile.day)
  const label = [
    `${tile.title}, ${action.toLowerCase()} par ${tile.mine ? 'toi' : pseudo}`,
    tile.rating !== null && `${tile.rating} sur 10`,
    tile.comment && `« ${tile.comment} »`,
    day,
  ]
    .filter(Boolean)
    .join(', ')
  const badge = `flex items-center justify-center rounded-full shadow-md ${big ? 'h-9 min-w-9 px-2 text-base lg:h-11 lg:min-w-11 lg:px-3 lg:text-xl' : 'h-6 min-w-6 px-1.5 text-xs lg:h-7 lg:min-w-7 lg:text-sm'}`
  const icon = big ? 'size-5 lg:size-6' : 'size-3 lg:size-3.5'
  return (
    <li className={big ? 'col-span-2 row-span-2' : ''}>
      <Link to={`/entity/${tile.entityId}`} aria-label={label} title={tile.title} className="group relative block h-full overflow-hidden rounded-lg bg-surface">
        <Jaquette
          src={tile.coverImageUrl}
          className="h-full w-full object-cover"
          repli={<span className="flex h-full items-center justify-center p-2 text-center text-xs font-semibold text-textDim">{tile.title}</span>}
        />
        {/* The link already says it all to a screen reader. */}
        <span
          aria-hidden="true"
          className={`absolute inset-0 flex flex-col items-center justify-center bg-surface/85 p-2 text-center text-textPrimary opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 motion-reduce:transition-none ${big ? 'text-base' : 'text-xs'}`}
        >
          {!tile.mine && <span className={`max-w-full truncate font-display font-bold ${big ? 'text-2xl' : 'text-sm'}`}>{pseudo}</span>}
          <span>
            {action} le {day}
          </span>
        </span>
        {!tile.mine && (
          <span
            // The palette is calibrated against the surface, in both themes.
            style={{ background: color, color: 'var(--color-surface)' }}
            className={`iozy-teinte absolute top-1.5 left-1.5 flex items-center justify-center overflow-hidden rounded-full font-display font-bold shadow-md ring-2 ring-surface ${big ? 'size-9 text-sm lg:size-11 lg:text-base' : 'size-6 text-[0.625rem] lg:size-[1.875rem] lg:text-xs'}`}
          >
            <AvatarCompte pseudo={pseudo} src={publicAvatarAddress(pseudo, avatarVersion)} />
          </span>
        )}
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
