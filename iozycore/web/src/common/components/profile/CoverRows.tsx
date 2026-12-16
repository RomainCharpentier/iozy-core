import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { TexteCoupe } from '@/common/components/TexteCoupe'
import { lignesCollection } from '@/common/lib/espacePartage'
import type { SharedCollectionItemDto, SharedFavoriteDto } from '@/common/types/share'
import { ProfileCover } from './ProfileCover'

// shortcut: more than any screen shows in two rows; raise it with the rows.
const MOST = 60

/** Past this many, a whole category shows smaller covers: hundreds of stamps must stay a page. */
const HUNDREDS = 40

/**
 * As many covers as whole rows hold; `whole`, all of them, larger, with what
 * is owned of each. The same elements in both, so no image loads again.
 * A cover past the last row is also taken out of the tab order: focusing it
 * would scroll the clipped list.
 */
export function CoverRows({
  works,
  linked,
  rows = 1,
  whole = false,
  flight,
  caption,
}: {
  works: (SharedFavoriteDto | SharedCollectionItemDto)[]
  linked: boolean
  rows?: 1 | 2
  whole?: boolean
  /** Names the covers of this list, when they glide (see changerAvecVols). */
  flight?: string
  /** More under a cover of the whole list: the gesture of a friend on a wish. */
  caption?: (entityId: string) => ReactNode
}) {
  const ref = useRef<HTMLUListElement>(null)

  // Before the paint: a change that glides photographs the covers at once.
  useLayoutEffect(() => {
    const ul = ref.current
    if (!ul) return
    const items = [...ul.children] as HTMLElement[]
    const measure = () => {
      for (const li of items) li.style.visibility = !whole && li.offsetTop > 0 && li.offsetTop >= ul.clientHeight ? 'hidden' : ''
    }
    measure()
    // The covers too: they take their width once loaded, and push the next ones down.
    const observer = new ResizeObserver(measure)
    observer.observe(ul)
    for (const li of items) observer.observe(li)
    return () => observer.disconnect()
  }, [works, whole])

  const clipped = `gap-2.5 overflow-hidden ${rows === 2 ? 'max-h-[234px]' : 'max-h-32'}`
  return (
    <ul ref={ref} className={`relative flex flex-wrap ${whole ? 'gap-x-4 gap-y-7 sm:gap-x-5' : clipped}`}>
      {(whole ? works : works.slice(0, MOST)).map((work) => (
        // Whole, as wide as its cover: the words under it never push it.
        <li key={work.entityId} className={whole ? 'flex w-min flex-col gap-2' : rows === 2 ? 'h-28' : 'h-32'}>
          <ProfileCover
            work={work}
            linked={linked}
            className={whole ? `w-max ${works.length > HUNDREDS ? 'h-28 sm:h-32' : 'h-40 sm:h-48'}` : 'h-full'}
            flight={flight && `${flight}-${work.entityId}`}
          />
          {whole && (
            <div data-vol={flight && `legende-${flight}-${work.entityId}`} className="w-0 min-w-full">
              <TexteCoupe as="p" texte={work.title} className="truncate text-sm font-semibold text-textPrimary" />
              {'ownedVolumeCount' in work &&
                lignesCollection(work).map((line) => (
                  <TexteCoupe key={line} as="p" texte={line} className="truncate text-mention text-textDim" />
                ))}
              {caption?.(work.entityId)}
            </div>
          )}
        </li>
      ))}
    </ul>
  )
}
