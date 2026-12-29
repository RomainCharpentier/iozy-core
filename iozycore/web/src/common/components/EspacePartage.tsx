import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Pencil } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import type { SharedSpaceDto } from '@/common/types/share'
import { showsNothing } from '@/common/lib/espacePartage'
import { ALL, allParts, FAVORITES_MAX, partsOf, worksCount, type ProfilePart } from '@/common/lib/profileParts'
import { changerAvecVols } from '@/common/lib/volJaquette'
import { FavoritesShelf } from '@/common/components/profile/FavoritesShelf'
import { ProfileActivity } from '@/common/components/profile/ProfileActivity'
import { ProfileHeader } from '@/common/components/profile/ProfileHeader'
import { ProfileMenu } from '@/common/components/profile/ProfileMenu'
import { ProfileWorks } from '@/common/components/profile/ProfileWorks'

/** The bar of the site floats over the top of the page. */
const UNDER_THE_BAR = 88

/** What the page shows below its menu. `sort` empty: the order that suits the part. */
interface Opened {
  key: string
  sort: string
}

/**
 * The profile of an account, the same for its owner (on Profil) and for anyone
 * (at /u/pseudo).
 *
 * <h2>The person first (owner, 2026-12-29)</h2>
 * The photo, the name, the friends and the favorites, in the colours of the
 * first favorite. Below, what the account did lately beside its works.
 *
 * <h2>One page that moves (2026-12-15)</h2>
 * The figures are the menu. A choice changes no address (owner): the covers
 * glide to their new place. What is open is kept in the history entry, so
 * coming back from a work finds it again.
 *
 * <h2>A cover opens the work (2026-12-12)</h2>
 * For anyone signed in (`lienFiche`), each cover leads to the page of the work
 * in the shared catalog, which shows the data of the one who reads it, never
 * the prices or notes of the profile's owner. A visitor without an account has
 * no such page: their covers stay still. What arrives is already filtered by
 * the server.
 */
export function EspacePartage({
  pseudo,
  data,
  avatar,
  lienFiche = false,
  actions,
  onChooseFavorites,
}: {
  pseudo: string
  data: SharedSpaceDto
  /** The address of the photo, null without one. */
  avatar: string | null
  /** Whether the covers open the page of their work: only for someone signed in. */
  lienFiche?: boolean
  /** The gestures toward this account (ask to be friends...), or the first one of an empty profile. */
  actions?: ReactNode
  /** Only for the owner. */
  onChooseFavorites?: () => void
}) {
  const page = useRef<HTMLDivElement>(null)
  const menu = useRef<HTMLDivElement>(null)
  const kept = (useLocation().state as { profil?: Partial<Opened> } | null)?.profil
  const [open, setOpen] = useState<Opened>({ key: kept?.key ?? ALL, sort: kept?.sort ?? '' })

  const parts = partsOf(data)
  const total = worksCount(data)
  const whole: ProfilePart = { key: ALL, label: 'Collection', count: total, works: data.collection.flatMap((u) => u.items) }
  // A part emptied since then shows everything; a single part is the page.
  const part =
    allParts(parts).find((p) => p.key === open.key) ?? (total > 0 && parts.length > 1 ? whole : (parts[0] as ProfilePart | undefined))

  // A line of the index goes away with its click: the focus follows to what it opened.
  const shown = part?.key
  const before = useRef(shown)
  useLayoutEffect(() => {
    if (before.current !== shown && document.activeElement === document.body) {
      page.current?.querySelector<HTMLElement>('[aria-expanded="true"]')?.focus({ preventScroll: true })
    }
    before.current = shown
  }, [shown])

  function choose(next: Opened) {
    if (next.key === open.key && next.sort === open.sort) return
    changerAvecVols(page.current, () => {
      setOpen(next)
      // Chosen from lower in the page: what opens starts under the menu.
      const top = menu.current?.getBoundingClientRect().top ?? 0
      if (top < 0) window.scrollBy({ top: top - UNDER_THE_BAR, behavior: 'instant' })
    })
    // Not `navigate`: it would count as a new screen and jump to its top.
    window.history.replaceState({ ...window.history.state, usr: { ...window.history.state?.usr, profil: next } }, '')
  }

  return (
    <div
      ref={page}
      data-profil-ambiance
      className={`@container flex flex-col gap-10 ${showsNothing(data) ? 'min-h-[68vh] justify-center' : ''}`}
    >
      <ProfileHeader pseudo={pseudo} data={data} avatar={avatar} actions={actions} />
      {data.favorites.length > 0 && (
        <section aria-label="Favoris" className="flex min-w-0 flex-col gap-1.5">
          <div className="flex min-h-11 items-center justify-center gap-1">
            <h2 className="font-display text-section font-bold tracking-[-0.02em] text-textPrimary">Favoris</h2>
            {onChooseFavorites && (
              <button
                type="button"
                onClick={onChooseFavorites}
                aria-label="Choisir mes favoris"
                title="Choisir mes favoris"
                className="-mr-11 flex h-11 w-11 items-center justify-center rounded-full text-textDim transition-colors hover:bg-softBtn hover:text-textPrimary"
              >
                <Pencil size={16} aria-hidden="true" />
              </button>
            )}
          </div>
          <FavoritesShelf works={data.favorites.slice(0, FAVORITES_MAX)} linked={lienFiche} />
        </section>
      )}
      {part && (
        <div
          className={`grid content-start gap-x-16 gap-y-10 ${
            data.activity.length > 0 ? '@5xl:grid-cols-[minmax(17rem,24.375rem)_minmax(0,1fr)]' : ''
          }`}
        >
          {/* A single part would only repeat the page below it. */}
          {parts.length > 1 && (
            <div ref={menu} className="col-span-full min-w-0">
              <ProfileMenu parts={parts} total={total} open={part.key} onOpen={(key) => choose({ ...open, key })} />
            </div>
          )}
          {/* In one column the works follow their menu, so the news come before both. */}
          {data.activity.length > 0 && (
            <div className="min-w-0 @max-5xl:-order-1">
              <ProfileActivity news={data.activity} linked={lienFiche} />
            </div>
          )}
          {/* A short part keeps the height of the screen: a page that shrinks would move the menu under the pointer. */}
          <div className={`min-w-0 ${parts.length > 1 ? 'min-h-[calc(100dvh-13rem)]' : ''}`}>
            <ProfileWorks
              data={data}
              part={part}
              inOthers={!parts.includes(part) && part !== whole}
              asked={open.sort}
              linked={lienFiche}
              onOpen={(key) => choose({ ...open, key })}
              onSort={(sort) => choose({ key: part.key, sort })}
            />
          </div>
        </div>
      )}
    </div>
  )
}
