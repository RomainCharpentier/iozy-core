import { useLayoutEffect, useRef, type CSSProperties } from 'react'
import { ALL, type ProfilePart } from '@/common/lib/profileParts'

/** The figures of the profile are its menu: each in the color of its part, the open one filled with it, and always in view. */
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
  const entries: Pick<ProfilePart, 'key' | 'label' | 'count' | 'color' | 'inside'>[] = [{ key: ALL, label: 'Tout', count: total, color: 'var(--color-accent)' }, ...parts]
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
      className="defilement-discret relative -mx-4 grid auto-cols-[minmax(min-content,1fr)] grid-flow-col gap-2 overflow-x-auto px-4 py-1 sm:mx-0 sm:px-0"
    >
      {entries.map((entry) => {
        const current = entry.key === open || entry.inside?.some((part) => part.key === open)
        return (
          <button
            key={entry.key}
            type="button"
            aria-pressed={current}
            onClick={() => onOpen(entry.key)}
            style={{ '--u': entry.color } as CSSProperties}
            className="pastille-partie relative min-w-19 rounded-2xl px-2 py-3 sm:min-w-25 sm:py-4"
          >
            {/* Alone, so it glides from one figure to the next. */}
            {current && <span aria-hidden="true" data-vol="profil-choix" className="absolute inset-0 rounded-2xl bg-(--u)" />}
            <span data-vol={`chiffre-${entry.key}`} className="relative flex w-full flex-col items-center gap-1">
              <span className="pastille-partie__nombre font-display text-2xl leading-none font-bold tracking-[-0.03em] tabular-nums sm:text-4xl">
                {entry.count}
              </span>{' '}
              <span className="w-full text-center text-mention leading-tight font-semibold sm:text-sm">{entry.label}</span>
            </span>
          </button>
        )
      })}
    </div>
  )
}
