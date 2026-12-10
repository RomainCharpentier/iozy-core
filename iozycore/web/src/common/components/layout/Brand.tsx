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
      className={`flex h-full min-h-11 items-center font-display font-semibold tracking-[-0.02em] text-textPrimary ${compact ? 'text-base' : 'text-lg'}`}
    >
      <span>
        Iozy<span className="text-accent">Core</span>
      </span>
    </a>
  )
}
