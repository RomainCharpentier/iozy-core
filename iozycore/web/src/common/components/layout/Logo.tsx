/**
 * The brush-drawn "IC" on its tile. The strokes are a mask (public/brand-mark.png,
 * made by `npm run icons`), so the tile takes the accent and the strokes the ink
 * on the accent, in both themes: a logo in the page follows the app theme (charter).
 */
export function Logo({ size }: { size: number }) {
  return (
    <span
      aria-hidden="true"
      className="inline-grid shrink-0 bg-accent"
      style={{ width: size, height: size, borderRadius: size * 0.234 }}
    >
      <span
        className="bg-accentInk"
        style={{
          mask: `url(${import.meta.env.BASE_URL}brand-mark.png) center / contain no-repeat`,
        }}
      />
    </span>
  )
}
