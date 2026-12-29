/** A rating out of 10, small and always in the same shape. */
export function RatingBadge({ rating, className = '' }: { rating: number; className?: string }) {
  return (
    <span
      className={`flex size-7.5 shrink-0 items-center justify-center rounded-full bg-vive font-display text-sm font-bold text-encreVive tabular-nums ${className}`}
    >
      <span className="sr-only">Noté </span>
      {rating}
    </span>
  )
}
