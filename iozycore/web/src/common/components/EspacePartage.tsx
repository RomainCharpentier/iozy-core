import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import type { SharedSpaceDto } from '@/common/types/share'
import { showsNothing } from '@/common/lib/espacePartage'
import { ALL, allParts, partsOf, RANKINGS, worksCount } from '@/common/lib/profileParts'
import { changerAvecVols } from '@/common/lib/volJaquette'
import { ProfileHeader } from '@/common/components/profile/ProfileHeader'
import { ProfileMenu } from '@/common/components/profile/ProfileMenu'
import { ProfileOverview, type Opened } from '@/common/components/profile/ProfileOverview'

/** The bar of the site floats over the top of the page. */
const UNDER_THE_BAR = 88

/**
 * The profile of an account, the same for its owner (on Profil) and for anyone
 * (at /u/pseudo).
 *
 * <h2>One page that moves (2026-12-15)</h2>
 * The figures are the menu. A choice changes no address (owner): the panel of
 * the part grows over the page and its covers glide to their larger place,
 * "Tout" brings everything back. What is open is kept in the history entry, so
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
  wishCaption,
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
  /** Only for a friend: who gives this wish. */
  wishCaption?: (entityId: string) => ReactNode
}) {
  const page = useRef<HTMLDivElement>(null)
  const menu = useRef<HTMLDivElement>(null)
  const kept = (useLocation().state as { profil?: Opened } | null)?.profil
  const [chosen, setChosen] = useState<Opened>(kept ?? { key: ALL, ranking: 0 })

  const parts = partsOf(data)
  // A part emptied since then shows everything.
  const known = allParts(parts).some((p) => p.key === chosen.key) && (chosen.key !== RANKINGS || chosen.ranking < data.tierLists.length)
  const open = known ? chosen : { key: ALL, ranking: 0 }

  // A line of the index goes away with its click: the focus follows to what it opened.
  const before = useRef(open.key)
  useLayoutEffect(() => {
    if (before.current !== open.key && document.activeElement === document.body) {
      page.current?.querySelector<HTMLElement>('[aria-expanded="true"]')?.focus({ preventScroll: true })
    }
    before.current = open.key
  }, [open.key])

  function choose(key: string, ranking = 0) {
    if (key === open.key && ranking === open.ranking) return
    const next = { key, ranking }
    changerAvecVols(page.current, () => {
      setChosen(next)
      // Chosen from lower in the page: what opens starts under the menu.
      const top = menu.current?.getBoundingClientRect().top ?? 0
      if (top < 0) window.scrollBy({ top: top - UNDER_THE_BAR, behavior: 'instant' })
    })
    // Not `navigate`: it would count as a new screen and jump to its top.
    window.history.replaceState({ ...window.history.state, usr: { ...window.history.state?.usr, profil: next } }, '')
  }

  return (
    <div ref={page} className={`@container flex flex-col gap-7 ${showsNothing(data) ? 'min-h-[68vh] justify-center' : ''}`}>
      <ProfileHeader pseudo={pseudo} data={data} avatar={avatar} actions={actions} />
      {/* A single part would only repeat the page below it. */}
      {parts.length > 1 && (
        <div ref={menu}>
          <ProfileMenu parts={parts} total={worksCount(data)} open={open.key} onOpen={choose} />
        </div>
      )}
      {/* A short part keeps the height of the screen: a page that shrinks would move the menu under the pointer. */}
      <div className={`flex flex-col gap-7 empty:hidden ${open.key === ALL ? '' : 'min-h-[calc(100dvh-13rem)]'}`}>
        <ProfileOverview
          data={data}
          parts={parts}
          open={open}
          onOpen={choose}
          linked={lienFiche}
          onChooseFavorites={onChooseFavorites}
          wishCaption={wishCaption}
        />
      </div>
    </div>
  )
}
