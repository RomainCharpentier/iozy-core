const RATINGS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]

/** A rating out of 10, none until one is chosen: choosing it again takes it away. */
export function RatingPicker({ value, onChange }: { value: number | null; onChange: (rating: number | null) => void }) {
  return (
    <div role="group" aria-label="Note sur 10" className="flex flex-wrap gap-[5px]">
      {RATINGS.map((rating) => (
        <button
          key={rating}
          type="button"
          aria-pressed={value === rating}
          onClick={() => onChange(value === rating ? null : rating)}
          className={`h-11 w-11 rounded-[11px] border font-display text-corps font-semibold transition ${
            value === rating ? 'border-accent bg-accent text-accentInk' : 'border-line bg-surface text-textPrimary hover:border-accent'
          }`}
        >
          {rating}
        </button>
      ))}
    </div>
  )
}
