import { Fragment, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Check, ChevronRight, Heart } from 'lucide-react'
import { listEntityTypes } from '@/common/api/entityTypes'
import { listWorks } from '@/common/api/works'
import { Couverture } from '@/common/components/Tuile'
import { usePleinCadre } from '@/common/components/pleinCadre/usePleinCadre'
import { useNow } from '@/common/hooks/useNow'
import { useWishlist } from '@/common/hooks/useWishlist'
import { jourDe } from '@/common/lib/espacePartage'
import { DISC, PILL, PILL_VIVID } from '@/common/lib/pill'
import { queryKeys } from '@/common/lib/queryKeys'
import { isoLocal } from '@/common/lib/releaseDate'
import { collecteParTome } from '@/common/lib/typeDeCollection'
import type { ActivityTileDto } from '@/common/types/share'
import { Face } from './FilAmis'
import { byWork, friendColors, whatOf } from './friendNews'

const RETOUR = { retour: { to: '/friends', libelle: 'Tes amis' } }

/** "hier", "lundi", then the date. */
function near(day: string, now: Date): string {
  const ago = Math.round((Date.parse(isoLocal(now)) - Date.parse(day)) / 86_400_000)
  if (ago === 0) return 'aujourd’hui'
  if (ago === 1) return 'hier'
  if (ago > 1 && ago < 7) return new Date(day).toLocaleDateString('fr-FR', { weekday: 'long', timeZone: 'UTC' })
  return jourDe(day)
}

/** What a friend did last, large, then the rest by work. The heart wishes a work without leaving. */
export function FriendNewsPage({ tiles }: { tiles: ActivityTileDto[] }) {
  const [latest, ...others] = byWork(tiles)
  const colors = friendColors(tiles)
  const now = useNow()
  const wishes = useWishes()
  usePleinCadre(latest[0].coverImageUrl)

  const who = (tile: ActivityTileDto, text: string) => (
    <span className="flex items-center gap-2.5 text-textDim">
      <Face who={tile.who} color={colors.get(tile.who.pseudo)} />
      <span className="min-w-0 truncate max-sm:whitespace-normal">{text}</span>{' '}
      {tile.rating !== null && (
        <span className="font-display text-[1.625rem] leading-none font-bold text-accentText">
          {tile.rating} <span className="sr-only">sur 10</span>
        </span>
      )}
    </span>
  )
  const did = (tile: ActivityTileDto) => (
    <>
      {whatOf(tile)} · <time dateTime={tile.day}>{near(tile.day, now)}</time>
    </>
  )
  const [first, ...also] = latest
  const state = wishes.of(first)

  return (
    <>
      <section aria-label={first.title} className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4.5 gap-y-5 sm:grid-rows-[1fr_auto_auto_1fr] sm:gap-x-11 sm:gap-y-0">
        <Couverture
          objet={{ titre: first.title, couverture: first.coverImageUrl }}
          aspect="aspect-[2/3]"
          className="w-[8.25rem] rounded-[9px] shadow-2xl sm:col-start-1 sm:row-span-4 sm:row-start-1 sm:w-[13.75rem]"
        />
        <div className="min-w-0 sm:col-start-2 sm:row-start-2">
          {who(first, `${first.who.pseudo} ${whatOf(first)} · ${near(first.day, now)}`)}
          <h2 className="mt-2 font-display text-[clamp(1.75rem,8vw,2.5rem)] leading-none font-bold tracking-[-0.045em] text-balance break-words sm:text-[clamp(2.5rem,5.9vw,4.75rem)]">{first.title}</h2>
          {first.comment && <p className="mt-3 line-clamp-6 max-w-[36em] text-pretty sm:mt-4 sm:text-xl">« {first.comment} »</p>}
          {also.map((tile) => (
            <div key={tile.who.pseudo} className="mt-3.5">
              {who(tile, `${tile.who.pseudo} ${whatOf(tile)} · ${near(tile.day, now)}`)}
              {tile.comment && <p className="mt-1 line-clamp-3 max-w-[44em]">« {tile.comment} »</p>}
            </div>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2.5 max-sm:col-span-2 sm:col-start-2 sm:row-start-3 sm:mt-6">
          {state === 'mine' && (
            <p className="mr-1.5 inline-flex items-center gap-2 text-lg font-semibold">
              <Check size={18} strokeWidth={3} aria-hidden="true" className="text-vive" />
              Chez toi
            </p>
          )}
          {(state === 'wished' || state === 'free') && (
            <button type="button" aria-pressed={state === 'wished'} disabled={wishes.busy} onClick={() => wishes.toggle(first)} className={state === 'wished' ? PILL_VIVID : PILL}>
              <Heart size={18} aria-hidden="true" className={state === 'wished' ? 'fill-current' : ''} />
              Je le veux
            </button>
          )}
          <Link to={`/entity/${first.entityId}`} state={RETOUR} className={PILL}>
            Voir la fiche
            <ChevronRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </section>

      <ul className="grid gap-x-8.5 gap-y-6 sm:grid-cols-2 sm:gap-y-8 lg:grid-cols-3">
        {others.map((news) => (
          <li key={news[0].entityId} className="relative min-w-0">
            <Link to={`/entity/${news[0].entityId}`} state={RETOUR} className="group flex gap-4">
              <Couverture objet={{ titre: news[0].title, couverture: news[0].coverImageUrl }} titled aspect="aspect-[2/3]" className={`${SMALL} shrink-0 self-start rounded-[7px] shadow-token-elevated`} />{' '}
              <span className="min-w-0 flex-1">
                {news.map((tile, i) => (
                  <Fragment key={tile.who.pseudo}>
                    <span className={`block [&>span>span:last-child:not(:nth-child(2))]:ml-auto ${i > 0 ? 'mt-3' : ''}`}>{who(tile, tile.who.pseudo)}</span>{' '}
                    {i === 0 && <span className="mt-2 line-clamp-2 leading-tight font-semibold group-hover:underline">{tile.title}</span>}{' '}
                    <span className="mt-1 block text-sm text-textDim">{did(tile)}</span>{' '}
                    {tile.comment && <span className="mt-2 line-clamp-4 text-[0.9375rem]">« {tile.comment} »</span>}
                  </Fragment>
                ))}
              </span>
            </Link>
            <Corner>
              <WishDisc tile={news[0]} wishes={wishes} />
            </Corner>
          </li>
        ))}
      </ul>
    </>
  )
}

const SMALL = 'w-25.5 lg:w-[7.375rem]'

/** Beside the link and never inside it, on the corner of its cover. */
function Corner({ children }: { children: ReactNode }) {
  return <div className={`pointer-events-none absolute top-0 left-0 flex aspect-[2/3] items-end justify-end p-1.75 [&>*]:pointer-events-auto ${SMALL}`}>{children}</div>
}

function WishDisc({ tile, wishes }: { tile: ActivityTileDto; wishes: ReturnType<typeof useWishes> }) {
  const state = wishes.of(tile)
  if (state === 'unknown') return null
  if (state === 'mine') {
    return (
      <span role="img" aria-label="Chez toi" className={`${DISC} pointer-events-none! bg-textPrimary text-background`}>
        <Check size={17} strokeWidth={3} aria-hidden="true" />
      </span>
    )
  }
  return (
    <button
      type="button"
      aria-label={`Je veux ${tile.title}`}
      title="Je le veux"
      aria-pressed={state === 'wished'}
      disabled={wishes.busy}
      onClick={() => wishes.toggle(tile)}
      className={`${DISC} bg-black/80 text-white`}
    >
      <Heart size={16} aria-hidden="true" className={state === 'wished' ? 'fill-current' : ''} />
    </button>
  )
}

/** Whether a work is mine or wished; "unknown" until everything that says it was read: no button then. */
function useWishes() {
  const navigate = useNavigate()
  const wishlist = useWishlist()
  const works = useQuery({ queryKey: queryKeys.works.list, queryFn: listWorks })
  const types = useQuery({ queryKey: queryKeys.entityTypes.all, queryFn: listEntityTypes })
  const known = !!works.data && !!types.data && !wishlist.isLoading && !wishlist.isError
  const entriesOf = (tile: ActivityTileDto) => wishlist.entries.filter((entry) => entry.entityId === tile.entityId)

  return {
    busy: wishlist.isPending,
    of: (tile: ActivityTileDto): 'unknown' | 'mine' | 'wished' | 'free' => {
      if (!known) return 'unknown'
      if (works.data.some((work) => work.entityId === tile.entityId && work.ownedCount > 0)) return 'mine'
      return entriesOf(tile).length > 0 ? 'wished' : 'free'
    },
    toggle: (tile: ActivityTileDto) => {
      const [wish, ...more] = entriesOf(tile)
      const { entityId } = tile
      // Several volumes wished: which one to take back is a question for its page.
      if (more.length > 0) return navigate(`/entity/${entityId}`, { state: RETOUR })
      if (wish) return wishlist.remove(wish.id, wish.variantId ? { entityId, variantId: wish.variantId } : { entityId })
      // A series is wished by its volumes: the first one starts it.
      const series = collecteParTome(types.data?.find((type) => type.id === tile.entityTypeId)?.code)
      wishlist.add({ entityId, ...(series && { volumeNumber: 1 }) })
    },
  }
}
