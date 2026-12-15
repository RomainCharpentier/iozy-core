import { useLayoutEffect, useRef, type CSSProperties } from 'react'
import { ALL, type ProfilePart } from '@/common/lib/profileParts'

/** As many figures as one row of a desktop holds, large. */
const ONE_ROW = 8

/**
 * The figures of the profile are its menu: each in the color of its part, the
 * open one filled with it. Large on one row; when there are many, smaller and
 * on as many rows as they need, so none is out of sight. A phone slides them
 * sideways, the open one always in view.
 */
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
  const entries = [{ key: ALL, label: 'Tout', count: total, color: 'var(--color-accent)' }, ...parts]
  const many = entries.length > ONE_ROW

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
      className={`defilement-discret relative -mx-4 grid grid-flow-col gap-2 overflow-x-auto px-4 py-1 sm:mx-0 sm:px-0 ${
        many ? 'auto-cols-max grid-rows-2 sm:flex sm:flex-wrap sm:justify-center' : 'auto-cols-[minmax(min-content,1fr)]'
      }`}
    >
      {entries.map((entry) => {
        const current = entry.key === open
        return (
          <button
            key={entry.key}
            type="button"
            aria-pressed={current}
            onClick={() => onOpen(entry.key)}
            style={{ '--u': entry.color } as CSSProperties}
            className={`pastille-partie relative ${many ? 'min-h-11 rounded-full px-4' : 'min-w-19 rounded-2xl px-2 py-3 sm:min-w-28 sm:py-4'}`}
          >
            {/* Alone, so it glides from one figure to the next. */}
            {current && (
              <span
                aria-hidden="true"
                data-vol="profil-choix"
                className={`absolute inset-0 bg-(--u) ${many ? 'rounded-full' : 'rounded-2xl'}`}
              />
            )}
            <span
              data-vol={`chiffre-${entry.key}`}
              className={`relative flex items-center ${many ? 'justify-center gap-2' : 'w-full flex-col gap-1'}`}
            >
              <span
                className={`pastille-partie__nombre font-display leading-none font-bold tabular-nums ${
                  many ? 'text-lg' : 'text-2xl tracking-[-0.03em] sm:text-4xl'
                }`}
              >
                {entry.count}
              </span>{' '}
              <span className={`text-center font-semibold ${many ? 'text-sm whitespace-nowrap' : 'w-full text-mention leading-tight sm:text-sm'}`}>
                {entry.label}
              </span>
            </span>
          </button>
        )
      })}
    </div>
  )
}
