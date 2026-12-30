import { Grid3x3, LayoutGrid, Library, List, Trophy, type LucideIcon } from 'lucide-react'
import type { AffichageCollection } from '@/common/lib/preferencesCollection'

const AFFICHAGES: { cle: AffichageCollection; libelle: string; icone: LucideIcon }[] = [
  { cle: 'etageres', libelle: 'Étagères', icone: Library },
  { cle: 'jaquettes', libelle: 'Jaquettes', icone: LayoutGrid },
  { cle: 'compact', libelle: 'Compact', icone: Grid3x3 },
  { cle: 'lignes', libelle: 'Liste', icone: List },
]

/** How the collection is drawn: a habit. */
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
  onClassement: () => void
}) {
  const options = [
    ...AFFICHAGES.map((a) => ({ ...a, actif: !classement && a.cle === affichage, choisir: () => onChoisir(a.cle) })),
    { cle: 'classement', libelle: 'Classement', icone: Trophy, actif: classement, choisir: onClassement },
  ]
  return (
    <div role="radiogroup" aria-label="Affichage" className="flex items-center rounded-full bg-surface p-1">
      {options.map(({ cle, libelle, icone: Icone, actif, choisir }) => (
        <button
          key={cle}
          type="button"
          role="radio"
          aria-checked={actif}
          aria-label={libelle}
          title={libelle}
          onClick={choisir}
          className={`flex h-11 w-9 items-center sm:w-11 justify-center rounded-full transition-colors ${actif ? 'bg-textPrimary text-background' : 'text-textDim hover:text-textPrimary'}`}
        >
          <Icone size={18} aria-hidden="true" />
        </button>
      ))}
    </div>
  )
}
