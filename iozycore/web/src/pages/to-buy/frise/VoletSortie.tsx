import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, PackageCheck, X } from 'lucide-react'
import { Jaquette } from '@/common/components/Jaquette'
import type { ReleaseEntryDto } from '@/common/types/api'
import { cleDeSortie, estManquante, quandSort } from './releaseCalendar'
import { gradientFor } from '@/common/theme/gradient'

const RETOUR = { to: '/to-buy?vue=frise', libelle: 'Mes manques' }
/** Where the release stands for the collection, in one short sentence. */
function etat(entry: ReleaseEntryDto): string {
  if (entry.relation === 'OWNED') return 'Chez toi.'
  if (entry.relation === 'WANTED') return 'Dans tes envies, pas encore chez toi.'
  return 'Pas encore chez toi.'
}

/**
 * The panel of a chosen release (lot 251, A-22 "Choisir, puis agir").
 *
 * <p>A tap on the timeline only chooses: this panel says what was chosen and
 * holds the gestures. The one filled button is the one that moves forward -
 * "Je l'ai précommandé", for a release not yet owned, never for a guest. On a
 * computer it takes the place of a column; on a phone it is a sheet.
 *
 * <p>The focus enters it when it opens (its title), and Escape closes it: the
 * page then gives the focus back to the release that was chosen.
 */
export function VoletSortie({
  entry,
  aujourdHui,
  categorie,
  onFermer,
  onPrecommander,
  enCours,
}: {
  entry: ReleaseEntryDto
  aujourdHui: string
  categorie: string | null
  onFermer: () => void
  /** Absent for a guest, and for a release already owned. */
  onPrecommander?: () => void
  enCours: boolean
}) {
  const titre = useRef<HTMLHeadingElement>(null)
  // Keyed on the release, not on the object: a refetch of the calendar must not pull the focus back.
  const cle = cleDeSortie(entry)
  useEffect(() => {
    titre.current?.focus()
  }, [cle])
  useEffect(() => {
    const surEchap = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onFermer()
    }
    window.addEventListener('keydown', surEchap)
    return () => window.removeEventListener('keydown', surEchap)
  }, [onFermer])

  const manquante = estManquante(entry)

  return (
    <section
      aria-label="Sortie choisie"
      className="fixed inset-x-0 bottom-0 z-50 max-h-[80vh] overflow-y-auto rounded-t-2xl barre-verre p-5 shadow-token-sm ring-1 ring-ligneVerre lg:sticky lg:top-24 lg:inset-auto lg:z-auto lg:max-h-none lg:rounded-2xl lg:shadow-none"
    >
      <div className="flex items-start gap-4">
        <span className="block w-24 shrink-0 overflow-hidden rounded-md">
          <Jaquette
            src={entry.coverImageUrl}
            className="aspect-[2/3] w-full object-cover"
            repli={<span className="block aspect-[2/3] w-full" style={{ background: gradientFor(entry.entityTitle) }} />}
          />
        </span>
        <div className="min-w-0 flex-1">
          {categorie && <p className="text-textDim surtitre">{categorie}</p>}
          <h2 ref={titre} tabIndex={-1} className="mt-1 font-display text-section font-bold tracking-[-0.02em] text-textPrimary outline-none">
            {entry.entityTitle}
          </h2>
          {entry.label && <p className="mt-1 text-sm text-textDim">{entry.label}</p>}
        </div>
        <button type="button" onClick={onFermer} aria-label="Fermer l’aperçu" className="btn-discret -mt-2 -mr-2 w-11 px-0">
          <X size={20} aria-hidden />
        </button>
      </div>

      <p className="mt-4 font-display text-lg font-bold text-textPrimary">{etat(entry)}</p>
      <dl className="mt-3 flex flex-col gap-2 border-t border-line pt-3 text-sm">
        <div className="flex justify-between gap-4">
          <dt className="text-textDim">Sortie</dt>
          <dd className="text-right font-semibold text-textPrimary">{quandSort(entry, aujourdHui)}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-textDim">Date donnée par</dt>
          <dd className="text-right font-semibold text-textPrimary">{entry.source === 'MANUAL' ? 'ta fiche' : 'l’éditeur'}</dd>
        </div>
      </dl>

      <div className="mt-5 flex flex-col gap-2">
        {manquante && onPrecommander && (
          <button type="button" onClick={onPrecommander} disabled={enCours} className="btn-primaire w-full justify-center">
            <PackageCheck size={18} aria-hidden />
            Je l’ai précommandé
          </button>
        )}
        <Link to={`/entity/${entry.entityId}`} state={{ retour: RETOUR }} className="btn-secondaire w-full justify-center">
          Ouvrir la fiche
          <ArrowRight size={16} aria-hidden />
        </Link>
      </div>
    </section>
  )
}
