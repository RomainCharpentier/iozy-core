import { useLayoutEffect, useRef } from 'react'
import { ALL, type ProfilePart } from '@/common/lib/profileParts'

/** The figures of the profile are its menu: the open one is underlined, and always in view. */
export function ProfileMenu({
  parts,
  total,
  open,
  onOpen,
}: {
  parts: ProfilePart[]
  total: number
  open: string
  onOpen: (key: string) => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  const entries: Pick<ProfilePart, 'key' | 'label' | 'count' | 'inside'>[] = [
    ...(total > 0 ? [{ key: ALL, label: 'Collection', count: total }] : []),
    ...parts,
  ]
  // Before the paint: the move photographs the menu where it ends up.
  useLayoutEffect(() => {
    const group = ref.current
    const current = group?.querySelector<HTMLElement>('[aria-pressed="true"]')
    if (group && current) group.scrollLeft = current.offsetLeft - (group.clientWidth - current.offsetWidth) / 2
  }, [open])

  return (
    <div
      ref={ref}
      role="group"
      aria-label="Parties du profil"
      className="defilement-discret relative -mx-4 flex overflow-x-auto border-b border-line px-4 sm:mx-0 sm:px-0"
    >
      <div className="mx-auto flex sm:gap-3">
        {entries.map((entry) => {
          const current = entry.key === open || entry.inside?.some((part) => part.key === open)
          return (
            <button
              key={entry.key}
              type="button"
              aria-pressed={current}
              onClick={() => onOpen(entry.key)}
              className={`relative flex shrink-0 flex-col items-center px-4 pt-2 pb-4 transition-colors sm:px-6.5 ${
                current ? 'text-textPrimary' : 'text-textDim hover:text-textPrimary'
              }`}
            >
              <span className="font-display text-3xl leading-tight font-bold tracking-[-0.04em] tabular-nums sm:text-[2.125rem]">{entry.count}</span>{' '}
              <span className="text-[0.9375rem] font-semibold whitespace-nowrap sm:text-base">{entry.label}</span>
              {/* Alone, so it glides from one figure to the next. */}
              {current && <span aria-hidden="true" data-vol="profil-choix" className="absolute inset-x-0 bottom-0 h-0.75 bg-textPrimary" />}
            </button>
          )
        })}
      </div>
    </div>
  )
}
