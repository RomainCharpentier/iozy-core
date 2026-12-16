import { useLayoutEffect, useRef, type RefObject } from 'react'
import { mouvementReduit } from '@/common/lib/volJaquette'
import type { WorkElementDto } from '@/common/types/api'

/** Fades in the tiles that were just added or removed. The others do not move, and opening the page plays nothing. */
export function useFadeChangedTiles(list: RefObject<HTMLElement | null>, elements: WorkElementDto[]) {
  const before = useRef(new Map<string, boolean>())
  useLayoutEffect(() => {
    const known = before.current
    before.current = new Map(elements.map((e) => [e.key, e.state === 'OWNED']))
    const changed = elements.filter((e) => known.has(e.key) && known.get(e.key) !== (e.state === 'OWNED'))
    if (changed.length === 0 || mouvementReduit()) return
    const keys = new Set(changed.map((e) => e.key))
    for (const tile of list.current?.querySelectorAll<HTMLElement>('[data-element-cle]') ?? []) {
      if (!keys.has(tile.dataset.elementCle!)) continue
      tile.animate?.([{ opacity: 0, transform: 'scale(.94)' }, {}], { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' })
    }
  }, [list, elements])
}
