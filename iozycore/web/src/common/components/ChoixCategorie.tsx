import type { EntityTypeDto } from '@/common/types/api'

/** Everything, or one category at a time: above what is shown, on the home page and in the collection. */
export function ChoixCategorie({ types, choisi, onChoisir }: { types: EntityTypeDto[]; choisi: string | null; onChoisir: (typeId: string | null) => void }) {
  if (types.length < 2) return null
  return (
    <div role="group" aria-label="Catégorie" className="defilement-discret flex max-w-full gap-2 overflow-x-auto p-0.5">
      {[null, ...types].map((t) => {
        const actif = choisi === (t?.id ?? null)
        return (
          <button
            key={t?.id ?? 'all'}
            type="button"
            aria-pressed={actif}
            onClick={() => onChoisir(t?.id ?? null)}
            className={`min-h-11 shrink-0 rounded-full px-4.5 font-semibold whitespace-nowrap ${actif ? 'bg-textPrimary text-background' : 'bg-surface hover:bg-surface2'}`}
          >
            {t?.label ?? 'Tout'}
          </button>
        )
      })}
    </div>
  )
}
