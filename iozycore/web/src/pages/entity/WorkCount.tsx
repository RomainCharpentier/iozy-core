import { useState, type ReactNode } from 'react'
import { Check } from 'lucide-react'
import { formaterEuros } from '@/common/lib/formats'
import type { OwnershipResponse, WorkDto } from '@/common/types/api'
import { CLE_OEUVRE_ENTIERE, compteDesExtensions, estObjetUnique, phraseDesManques, phraseDuCompte, phraseProchaineSortie } from './elementsOeuvre'

/** "depuis mars 2025 · 24,50 €": when the copy came, and what it cost. */
function sinceWhen(copy: OwnershipResponse | undefined): string {
  if (!copy) return ''
  const month = new Date(`${copy.acquiredAt}T00:00:00`).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })
  return [`depuis ${month}`, copy.purchasePrice !== null && formaterEuros(copy.purchasePrice)].filter(Boolean).join(' · ')
}

/**
 * What I have of the work, in one very large figure.
 *
 * <h2>A total nobody knows</h2>
 * The count then stands alone, with "total inconnu" - never a guessed
 * denominator. When the work is counted in editions, the total can be typed
 * in place, says where a known one comes from, and can be cleared.
 */
export function WorkCount({
  work,
  terminee = false,
  consultation,
  total,
  ecartes,
  copy,
}: {
  work: WorkDto
  /** The publication is known to be over: one volume is then a single object. */
  terminee?: boolean
  /** The keys of the elements of this work set aside with "Pas ce tome". */
  ecartes?: ReadonlySet<string>
  consultation: boolean
  total: ReactNode
  /** My copy of a single object. */
  copy?: OwnershipResponse
}) {
  // A single object has no count: I have it, or not.
  const unique = estObjetUnique(work, terminee) || work.elementsSource?.provider === 'IGDB'
  const extensions = compteDesExtensions(work)
  const existing = work.elementsSource?.provider === 'BGG' && !work.elementsSource.fallback ? work.elements.filter((e) => e.key !== CLE_OEUVRE_ENTIERE).length : 0
  const manques = phraseDesManques(work, ecartes)
  const stopped = work.collectorStatusChosen && work.collectorStatus !== 'ONGOING' && !unique && (work.collectorStatus === 'PAUSED' ? 'en pause' : 'plus suivie')
  return (
    <div className="flex flex-col gap-1.5 empty:hidden">
      {consultation ? (
        !unique && <p className="font-display text-bloc font-bold text-textPrimary">{work.totalCount ?? work.elements.length} au catalogue</p>
      ) : unique ? (
        copy && (
          <p className={LINE}>
            <span className="inline-flex items-center gap-2 text-[1.1875rem] font-semibold text-vive">
              <Check size={16} strokeWidth={3} aria-hidden="true" />
              Chez toi
            </span>
            <span className="text-textDim">{[sinceWhen(copy), existing > 0 && `il existe ${existing} ${existing > 1 ? 'extensions' : 'extension'}`].filter(Boolean).join(' · ')}</span>
          </p>
        )
      ) : extensions ? (
        <p className={LINE}>
          <span className={FIGURE}>{extensions.chezToi}</span> <b className={BESIDE}>{extensions.chezToi > 1 ? 'extensions chez toi' : 'extension chez toi'}</b>
          {extensions.existantes !== null && <span className="text-textDim">il en existe {extensions.existantes}</span>}
        </p>
      ) : (
        <div className={LINE}>
          {/* The figures are for the eye, the phrase for the ear. */}
          <p aria-hidden="true" className="tabular-nums">
            <span className={FIGURE}>{work.ownedCount}</span>
            {work.totalCount !== null && <b className={`${BESIDE} ml-1.5`}> sur {work.totalCount}</b>}
          </p>
          <p className="sr-only">{phraseDuCompte(work)}</p>
          {manques && <p className="text-textDim">{manques}</p>}
          {stopped && <p className="text-textDim">{stopped}</p>}
          {total}
        </div>
      )}
      {work.nextRelease && (
        <p className="text-secondaire font-medium text-textPrimary">
          <span className="font-bold">Prochaine sortie : </span>
          {phraseProchaineSortie(work.nextRelease)}
        </p>
      )}
    </div>
  )
}

const LINE = 'flex flex-wrap items-baseline gap-x-2.5 gap-y-1'
const FIGURE = 'font-display text-[3.25rem] leading-none font-bold tracking-[-0.035em] text-vive tabular-nums'
const BESIDE = 'text-[1.1875rem] font-bold text-textPrimary'

/** "total inconnu", or where the total comes from; typed, changed or cleared in place. */
export function TotalOeuvre({
  total,
  provenance,
  editable,
  enCours,
  erreur,
  onEnregistrer,
}: {
  total: number | null
  provenance: string | null
  /** The work is counted in editions whose total a person may type. */
  editable: boolean
  enCours: boolean
  erreur: string | null
  /** A number, or null to clear the total. */
  onEnregistrer: (total: number | null) => Promise<unknown>
}) {
  const [saisie, setSaisie] = useState<string | null>(null)

  if (saisie !== null) {
    const valeur = Number.parseInt(saisie, 10)
    const valide = Number.isInteger(valeur) && valeur >= 1 && valeur <= 999
    return (
      <form
        className="flex flex-wrap items-center gap-2"
        onSubmit={(event) => {
          event.preventDefault()
          if (!valide) return
          void onEnregistrer(valeur).then(() => setSaisie(null), () => undefined)
        }}
      >
        <input
          type="number"
          inputMode="numeric"
          min={1}
          max={999}
          autoFocus
          value={saisie}
          onChange={(event) => setSaisie(event.target.value)}
          aria-label="Total de l’édition"
          placeholder="Total"
          className="champ w-28"
        />
        <button type="submit" disabled={!valide || enCours} className="btn-primaire">
          {enCours ? 'Enregistrement...' : 'Enregistrer'}
        </button>
        <button type="button" onClick={() => setSaisie(null)} className="min-h-11 px-2 text-sm text-textDim">
          Annuler
        </button>
        {total !== null && (
          <button
            type="button"
            disabled={enCours}
            onClick={() => void onEnregistrer(null).then(() => setSaisie(null), () => undefined)}
            className="min-h-11 px-2 text-sm text-textDim underline underline-offset-4 disabled:opacity-50"
          >
            Effacer le total
          </button>
        )}
        {erreur && <span className="w-full text-sm text-dangerText">{erreur}</span>}
      </form>
    )
  }

  return (
    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-corps text-textDim">
      {total === null ? (
        <span>total inconnu</span>
      ) : (
        <span>
          {total} {total > 1 ? 'tomes' : 'tome'}
          {provenance && `, ${provenance}`}
        </span>
      )}
      {editable && (
        <>
          <button
            type="button"
            onClick={() => setSaisie(total === null ? '' : String(total))}
            aria-label={total === null ? undefined : 'Corriger le total'}
            className="min-h-11 font-semibold text-textPrimary underline decoration-[var(--color-vive)] underline-offset-4"
          >
            {total === null ? 'Saisir le total' : 'Corriger'}
          </button>
        </>
      )}
      {erreur && <span className="w-full text-sm text-dangerText">{erreur}</span>}
    </p>
  )
}
