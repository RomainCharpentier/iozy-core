import { useState, type ReactNode } from 'react'
import type { CollectorStatus, WorkDto } from '@/common/types/api'
import { compteDesExtensions, estObjetUnique, LIBELLES_STATUT, phraseDesManques, phraseDuCompte, phraseProchaineSortie } from './elementsOeuvre'

/**
 * The glass panel of the entity page (lot 213, mock-up "A · plein cadre"):
 * the count in very large figures, the ring in the vivid tone, what is
 * missing, the next release, then the grid of the elements.
 *
 * <h2>A total nobody knows</h2>
 * The count then stands alone, with "total inconnu" - never a guessed
 * denominator. When the work is counted in editions, the total can be typed
 * in place, says where a known one comes from, and can be cleared.
 */
export function PanneauOeuvre({
  work,
  terminee = false,
  consultation,
  total,
  statut,
  grille,
  question,
  ecartes,
}: {
  work: WorkDto
  /** The publication is known to be over: one volume is then a single object. */
  terminee?: boolean
  /** The keys of the elements of this work set aside with "Pas ce tome". */
  ecartes?: ReadonlySet<string>
  consultation: boolean
  total: ReactNode
  /** The collector status control; absent for a visitor. */
  statut?: ReactNode
  grille: ReactNode
  /** A question the last gesture asks before it runs (which console), in place. */
  question?: ReactNode
}) {
  const totalConnu = work.totalCount !== null
  const manques = phraseDesManques(work, ecartes)
  // A single object has no count: its one element already says whether I have it.
  const unique = estObjetUnique(work, terminee)
  const extensions = compteDesExtensions(work)
  const prochaineSortie = work.nextRelease && (
    <p className="text-secondaire font-medium">
      <span className="font-bold">Prochaine sortie : </span>
      {phraseProchaineSortie(work.nextRelease)}
    </p>
  )
  return (
    <section aria-label="Ma collection de cette œuvre" className="flex flex-col gap-5">
      {unique ? (
        prochaineSortie
      ) : extensions && !consultation ? (
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="aplat flex w-full flex-wrap items-baseline gap-x-5 gap-y-1 px-6 py-4 sm:w-auto">
            <p className="font-display text-[clamp(3.5rem,6vw,5rem)] leading-[0.85] font-bold tracking-[-0.06em] tabular-nums">
              {extensions.chezToi}
            </p>
            <div className="flex flex-col">
              <p className="text-section font-bold">
                {extensions.chezToi > 1 ? 'extensions chez toi' : 'extension chez toi'}
              </p>
              {extensions.existantes !== null && <p className="text-secondaire font-medium">Il en existe {extensions.existantes}</p>}
              {prochaineSortie}
            </div>
          </div>
          {statut && <div className="flex flex-wrap items-center gap-3">{statut}</div>}
        </div>
      ) : consultation ? (
        <p className="font-display text-bloc font-bold text-textPrimary">
          {totalConnu ? `${work.totalCount} au catalogue` : `${work.elements.length} au catalogue`}
        </p>
      ) : (
        <>
          {/* Lot 227, "les tomes d'abord": the count is the one flat block of the page, a
              band in the cover colour - the figure, then what is missing. The status and
              the shelving gesture sit on the same line, the volumes right under it. */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            {/* Full width on a phone: shrink-wrapped, it stopped a few pixels short of the gutter. */}
            <div className="aplat flex w-full flex-wrap items-baseline gap-x-5 gap-y-1 px-6 py-4 sm:w-auto">
              <p className="font-display text-[clamp(3.5rem,6vw,5rem)] leading-[0.85] font-bold tracking-[-0.06em] tabular-nums">
                {/* "1 / 6" is read "1 slash 6": the figures are for the eye, the phrase for the ear. */}
                <span aria-hidden="true">{totalConnu ? `${work.ownedCount} / ${work.totalCount}` : `${work.ownedCount}`}</span>
                <span className="sr-only">{phraseDuCompte(work)}</span>
              </p>
              <div className="flex flex-col">
                {manques && <p className="text-section font-bold">{manques}</p>}
                {prochaineSortie}
              </div>
            </div>
            {statut && <div className="flex flex-wrap items-center gap-3">{statut}</div>}
          </div>
          {total}
        </>
      )}
      {consultation && statut}
      {grille}
      {question}
    </section>
  )
}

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

/** Does the collector complete this work? Yes / later / no: whether its gaps count as missing. */
export function StatutCollection({
  statut,
  onChoisir,
  enCours,
}: {
  statut: CollectorStatus
  onChoisir: (statut: CollectorStatus) => void
  enCours: boolean
}) {
  const ordre: CollectorStatus[] = ['ONGOING', 'PAUSED', 'DROPPED']
  return (
    <div role="radiogroup" aria-label="Je complète cette série ?" className="flex flex-wrap items-center gap-2">
      <span className="text-secondaire font-semibold text-textDim">Je complète cette série ?</span>
      {ordre.map((choix) => {
        const actif = choix === statut
        return (
          <button
            key={choix}
            type="button"
            role="radio"
            aria-checked={actif}
            disabled={enCours}
            onClick={() => !actif && onChoisir(choix)}
            className={`iozy-teinte min-h-11 rounded-full px-4 text-sm font-semibold disabled:opacity-60 ${
              actif ? 'bg-vive text-encreVive' : 'iozy-verre text-textPrimary'
            }`}
          >
            {LIBELLES_STATUT[choix]}
          </button>
        )
      })}
    </div>
  )
}
