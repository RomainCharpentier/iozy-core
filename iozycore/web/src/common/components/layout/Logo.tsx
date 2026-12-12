/**
 * The brush-drawn "IC" alone, without its tile: the tile is for the app icons.
 * The strokes are a mask (public/brand-mark.png, made by `npm run icons`) painted
 * in the ink of the theme, like "Iozy" in the wordmark.
 */
export function Logo({ size }: { size: number }) {
  return (
    <span
      aria-hidden="true"
      className="inline-block shrink-0 bg-textPrimary"
      style={{
        width: size,
        height: size,
        mask: `url(${import.meta.env.BASE_URL}brand-mark.png) center / contain no-repeat`,
      }}
    />
  )
}
