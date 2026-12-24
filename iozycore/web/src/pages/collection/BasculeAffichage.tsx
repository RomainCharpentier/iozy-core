import type { AffichageCollection } from '@/common/lib/preferencesCollection'

const AFFICHAGES: { cle: AffichageCollection; libelle: string }[] = [
  { cle: 'etageres', libelle: 'Étagères' },
  { cle: 'compact', libelle: 'Compact' },
  { cle: 'lignes', libelle: 'Liste' },
]

/** Shelves with spines, or small covers: a habit, the same in a room and on a shelf page. */
export function BasculeAffichage({
  affichage,
  onChoisir,
  classement = false,
  onClassement,
}: {
  affichage: AffichageCollection
  onChoisir: (affichage: AffichageCollection) => void
  /** The Classement view (A-26): in the address, not a remembered habit. */
  classement?: boolean
  /** Without it (a category page), no Classement option. */
  onClassement?: () => void
}) {
  return (
    <div role="radiogroup" aria-label="Affichage" className="flex items-center rounded-full bg-softBtn p-1 sm:gap-1">
      {AFFICHAGES.map(({ cle, libelle }) => {
        const actif = !classement && cle === affichage
        return (
          <button
            key={cle}
            type="button"
            role="radio"
            aria-checked={actif}
            onClick={() => onChoisir(cle)}
            className={`min-h-11 rounded-full px-2 max-[380px]:px-1 text-secondaire sm:px-3 whitespace-nowrap transition-colors ${
              actif ? 'bg-surface font-semibold text-textPrimary shadow-token-sm' : 'text-faint hover:text-textPrimary'
            }`}
          >
            {libelle}
          </button>
        )
      })}
      {onClassement && (
      <button
        type="button"
        role="radio"
        aria-checked={classement}
        onClick={onClassement}
        className={`min-h-11 rounded-full px-2 max-[380px]:px-1 text-secondaire sm:px-3 whitespace-nowrap transition-colors ${
          classement ? 'bg-surface font-semibold text-textPrimary shadow-token-sm' : 'text-faint hover:text-textPrimary'
        }`}
      >
        Classement
      </button>
      )}
    </div>
  )
}
