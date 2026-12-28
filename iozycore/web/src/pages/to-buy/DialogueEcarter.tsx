import { useState, type FormEvent } from 'react'
import { useModalA11y } from '@/common/hooks/useModalA11y'
import { libelleEcarter } from '@/common/lib/libellesAchat'
import type { ToBuyLineDto } from '@/common/types/api'

/**
 * "Pas ce tome" (maquette `mes-manques-v5.html`): choose what of a line one
 * does not want. Nothing is chosen at first: setting aside is never a default.
 * A wish is not offered: removing it is its own gesture.
 */
export function DialogueEcarter({
  ligne,
  onEcarter,
  onFermer,
}: {
  ligne: ToBuyLineDto
  onEcarter: (keys: string[]) => void
  onFermer: () => void
}) {
  const ref = useModalA11y<HTMLFormElement>(true, onFermer)
  const [choisis, setChoisis] = useState<Set<string>>(new Set())
  const valider = (event: FormEvent) => {
    event.preventDefault()
    if (choisis.size === 0) return
    onEcarter(ligne.elements.filter((e) => choisis.has(e.key)).map((e) => e.key))
    onFermer()
  }

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center p-4 sm:items-center">
      <button type="button" tabIndex={-1} aria-hidden="true" className="absolute inset-0 bg-scrim" onClick={onFermer} />
      <form
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby="titre-ecarter"
        onSubmit={valider}
        className="entree-douce iozy-verre iozy-verre--fort relative flex max-h-[80vh] w-full max-w-md flex-col gap-4 rounded-3xl p-6"
      >
        <div>
          <h2 id="titre-ecarter" className="font-display text-section font-bold tracking-[-0.02em] text-textPrimary">
            {libelleEcarter(ligne)} : {ligne.title}
          </h2>
        </div>
        <fieldset className="flex flex-col overflow-y-auto">
          <legend className="sr-only">Ce que tu écartes</legend>
          {ligne.elements.filter((e) => e.state !== 'WANTED').map((element) => (
            <label key={element.key} className="flex min-h-11 items-center gap-3 text-sm text-textPrimary">
              <input
                type="checkbox"
                className="size-5 accent-accent"
                checked={choisis.has(element.key)}
                onChange={() =>
                  setChoisis((avant) => {
                    const apres = new Set(avant)
                    if (apres.has(element.key)) apres.delete(element.key)
                    else apres.add(element.key)
                    return apres
                  })
                }
              />
              {element.label}
            </label>
          ))}
        </fieldset>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-discret" onClick={onFermer}>
            Annuler
          </button>
          <button type="submit" className="btn-primaire" disabled={choisis.size === 0}>
            Écarter
          </button>
        </div>
      </form>
    </div>
  )
}
