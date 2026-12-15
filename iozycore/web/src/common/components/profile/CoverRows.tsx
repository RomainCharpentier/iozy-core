import { useEffect, useRef } from 'react'
import type { SharedFavoriteDto } from '@/common/types/share'
import { ProfileCover } from './ProfileCover'

// shortcut: more than any screen shows in two rows; raise it with the rows.
const MOST = 60

/**
 * As many covers as whole rows hold. A cover past the last row is also taken
 * out of the tab order: focusing it would scroll the clipped list.
 */
export function CoverRows({ works, linked, rows = 1 }: { works: SharedFavoriteDto[]; linked: boolean; rows?: 1 | 2 }) {
  const ref = useRef<HTMLUListElement>(null)

  useEffect(() => {
    const ul = ref.current
    if (!ul) return
    const items = [...ul.children] as HTMLElement[]
    const measure = () => {
      for (const li of items) li.style.visibility = li.offsetTop > 0 && li.offsetTop >= ul.clientHeight ? 'hidden' : ''
    }
    // The covers too: they take their width once loaded, and push the next ones down.
    const observer = new ResizeObserver(measure)
    observer.observe(ul)
    for (const li of items) observer.observe(li)
    return () => observer.disconnect()
  }, [works])

  return (
    <ul ref={ref} className={`relative flex flex-wrap gap-2.5 overflow-hidden ${rows === 2 ? 'max-h-[234px]' : 'max-h-32'}`}>
      {works.slice(0, MOST).map((work) => (
        <li key={work.entityId} className={rows === 2 ? 'h-28' : 'h-32'}>
          <ProfileCover work={work} linked={linked} className="h-full" />
        </li>
      ))}
    </ul>
  )
}
