import { Logo } from './Logo'

/**
 * The brand in the header: the name of the app, a link to its home. It does
 * not open the other Iozy apps any more: IozyCore stands on its own.
 *
 * <p>A plain link, not a router one: the gate renders this outside the router.
 * "Iozy" in ink, "Core" in accent (mockup v4), in one word: the two parts sit
 * in a single span, so a flex parent with a gap never splits them.
 */
export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <a
      href={import.meta.env.BASE_URL}
      className={`flex h-full min-h-11 items-center font-display font-semibold tracking-[-0.02em] text-textPrimary ${compact ? 'gap-2 text-lg' : 'gap-3 text-2xl'}`}
    >
      <Logo size={compact ? 34 : 44} />
      {/* Under 380px the symbol alone leaves room for the shortcuts; the name stays for screen readers. */}
      <span className={compact ? 'max-[379px]:sr-only' : undefined}>
        Iozy<span className="text-accent">Core</span>
      </span>
    </a>
  )
}
