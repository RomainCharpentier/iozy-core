import { useState, type FormEvent } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { updateOwnershipPrice } from '@/common/api/ownerships'
import { useModalA11y } from '@/common/hooks/useModalA11y'
import { invaliderApresPossession } from '@/common/lib/invalidations'
import { useToast } from '@/common/lib/toast'
import { lirePrix } from './lirePrix'

/** A copy just added by "Je l'ai", whose price can be said now. */
export interface AchatSansPrix {
  ownershipId: string
  /** "Frieren, tome 12". */
  nom: string
  /** The estimate the line showed, offered as a start; null when none was known. */
  suggere: number | null
}

/**
 * "Ajouter le prix" after "Je l'ai" (maquette `mes-manques-v5.html`): one
 * field per copy just added, filled with the estimate when there was one.
 * A field left empty adds nothing. What is saved counts at once in "Déjà
 * payé pour ta collection".
 */
export function DialoguePrix({ achats, onFermer }: { achats: AchatSansPrix[]; onFermer: () => void }) {
  const ref = useModalA11y<HTMLFormElement>(true, onFermer)
  const queryClient = useQueryClient()
  const toast = useToast()
  const [saisies, setSaisies] = useState(() => achats.map((a) => (a.suggere === null ? '' : a.suggere.toFixed(2).replace('.', ','))))
  const [enCours, setEnCours] = useState(false)
  const prix = saisies.map(lirePrix)
  const invalide = prix.some((p) => Number.isNaN(p))

  const enregistrer = async (event: FormEvent) => {
    event.preventDefault()
    if (invalide) return
    setEnCours(true)
    let notes = 0
    try {
      for (const [i, achat] of achats.entries()) {
        const montant = prix[i]
        if (montant === null) continue
        await updateOwnershipPrice(achat.ownershipId, montant)
        notes += 1
      }
      toast(notes === 0 ? 'Aucun prix noté' : notes === 1 ? 'Prix noté' : `${notes} prix notés`)
      onFermer()
    } catch (error) {
      toast(`Impossible de noter le prix : ${(error as Error).message}`)
      setEnCours(false)
    } finally {
      invaliderApresPossession(queryClient)
    }
  }

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center p-4 sm:items-center">
      <button type="button" tabIndex={-1} aria-hidden="true" className="absolute inset-0 bg-scrim" onClick={onFermer} />
      <form
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby="titre-prix"
        onSubmit={(e) => void enregistrer(e)}
        className="entree-douce iozy-verre iozy-verre--fort relative flex w-full max-w-md flex-col gap-4 rounded-3xl p-6"
      >
        <h2 id="titre-prix" className="font-display text-section font-bold text-textPrimary">
          Ajouter le prix
        </h2>
        {achats.map((achat, i) => (
          <label key={achat.ownershipId} className="flex flex-col gap-1 text-sm font-semibold text-textPrimary">
            {achat.nom} (€)
            <input
              inputMode="decimal"
              value={saisies[i]}
              data-modal-initial-focus={i === 0 ? '' : undefined}
              aria-invalid={Number.isNaN(prix[i])}
              onChange={(e) => setSaisies((avant) => avant.map((s, j) => (j === i ? e.target.value : s)))}
              className="min-h-11 rounded-xl bg-surface px-3 text-base font-normal tabular-nums ring-1 ring-line"
            />
          </label>
        ))}
        {invalide && <p className="text-sm text-textPrimary">Un prix entre 0 et 100 000 €.</p>}
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-discret" onClick={onFermer}>
            Plus tard
          </button>
          <button type="submit" className="btn-primaire" disabled={invalide || enCours}>
            Enregistrer
          </button>
        </div>
      </form>
    </div>
  )
}
