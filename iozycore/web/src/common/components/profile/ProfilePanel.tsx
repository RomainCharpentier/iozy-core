import type { CSSProperties, ReactNode } from 'react'
import { ChevronRight, X } from 'lucide-react'
import type { ProfilePart } from '@/common/lib/profileParts'

/** A part of the profile, on a panel in its color: a taste of it, or the whole of it once open. */
export function ProfilePanel({
  part,
  open,
  onToggle,
  wide = false,
  children,
}: {
  part: ProfilePart
  open: boolean
  onToggle: () => void
  /** Takes the whole row even closed. */
  wide?: boolean
  children: ReactNode
}) {
  return (
    <section
      aria-label={part.label}
      style={{ '--u': part.color } as CSSProperties}
      className={`relative flex min-w-0 grow flex-col gap-2 p-4 pt-2 sm:p-5 sm:pt-3 ${open || wide ? 'basis-full' : 'basis-[min(100%,22rem)]'}`}
    >
      {/* The background is an element of its own: it grows while the covers keep their shape. */}
      <span aria-hidden="true" data-vol={`fond-${part.key}`} className="panneau-partie absolute inset-0 -z-10 rounded-3xl" />
      <h2 className="font-display text-section font-bold tracking-[-0.02em] text-textPrimary">
        <button type="button" aria-expanded={open} onClick={onToggle} className="group flex min-h-11 w-full items-center justify-between gap-3 text-left">
          <span data-vol={`titre-${part.key}`}>
            {part.label} <span className="ml-0.5 font-body text-sm font-normal">{part.count}</span>
          </span>
          <span data-vol={`signe-${part.key}`} className="shrink-0">
            {open ? (
              <X size={18} aria-hidden="true" />
            ) : (
              <ChevronRight
                size={18}
                aria-hidden="true"
                className="transition-transform group-hover:translate-x-1 motion-reduce:transition-none"
              />
            )}
          </span>
        </button>
      </h2>
      {children}
    </section>
  )
}
