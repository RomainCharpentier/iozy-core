/** Beyond this, a strip of spines no longer reads: the sentence says the rest. */
export const DOS_MAX = 40

/**
 * Where a series stands, at a glance (maquette `a-acheter.html`): one spine
 * per volume, full when owned, hollow when missing, the next one in the vivid
 * tone. A screen reader hears the sentence instead.
 */
export function BandeDeDos({ possedes, total, prochain }: { possedes: number[]; total: number; prochain: number | null }) {
  if (total <= 1 || total > DOS_MAX) return null
  const chezToi = new Set(possedes)
  const n = possedes.filter((v) => v >= 1 && v <= total).length
  return (
    <span className="flex items-center gap-2">
      <span aria-hidden="true" className="flex h-4 items-stretch gap-px">
        {Array.from({ length: total }, (_, i) => {
          const numero = i + 1
          const classe =
            numero === prochain ? 'bg-accent' : chezToi.has(numero) ? 'bg-textPrimary/75' : 'ring-1 ring-textDim/45 ring-inset'
          return <span key={numero} className={`w-[5px] rounded-[1px] ${classe}`} />
        })}
      </span>
      <span className="sr-only">
        {n} sur {total} chez toi
      </span>
    </span>
  )
}
