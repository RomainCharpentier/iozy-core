import { useState } from 'react'
import { Check, Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Jaquette } from '@/common/components/Jaquette'
import { formaterEuros } from '@/common/lib/formats'
import type { ToBuyElementDto, ToBuyLineDto } from '@/common/types/api'
import type { Progress } from './missingGroups'
import { PanneauLateral } from './PanneauLateral'

/**
 * Everything a series lacks, beside the page: choose, then "Je les ai" (A-22).
 * What was taken leaves; what the server refused comes back still chosen, as
 * long as the series still lacks something.
 */
export function SeriesPanel({
  line,
  progress,
  priceOf,
  busy,
  onTake,
  onClose,
}: {
  line: ToBuyLineDto
  progress: Progress | null
  priceOf: (line: ToBuyLineDto) => { montant: number } | null
  busy: boolean
  /** Absent for a guest, and for what is not out yet. */
  onTake?: (elements: ToBuyElementDto[]) => void
  onClose: () => void
}) {
  const [keys, setKeys] = useState<Set<string>>(new Set())
  const chosen = line.elements.filter((e) => keys.has(e.key))
  const all = chosen.length === line.elements.length
  const price = chosen.length > 0 ? priceOf({ ...line, elements: chosen }) : null
  const toggle = (key: string) =>
    setKeys((before) => {
      const after = new Set(before)
      if (!after.delete(key)) after.add(key)
      return after
    })

  return (
    <PanneauLateral titre={`Ce qui manque de ${line.title}`} onFermer={onClose}>
      <div className="-mt-11 mb-5 pr-12">
        <h2 className="font-display text-4xl leading-tight font-bold tracking-[-0.03em] [overflow-wrap:anywhere]">
          <Link to={`/entity/${line.entityId}`} className="rounded-md hover:underline">
            {line.title}
          </Link>
        </h2>
        <p className="text-textDim">
          {progress ? `${progress.owned} sur ${progress.total}, il en manque ${line.elements.length}` : `Il en manque ${line.elements.length}`}
        </p>
      </div>
      <ul className="grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-4 sm:gap-x-4">
        {line.elements.map((element) => {
          const on = keys.has(element.key)
          const face = (
            <>
              <span className="relative mb-1.5 block aspect-2/3 overflow-hidden rounded-md">
                {/* The number, not the cover of the series again: ten times the same cover tells nothing. */}
                <Jaquette
                  src={element.coverImageUrl}
                  className="size-full object-cover"
                  repli={
                    <span aria-hidden="true" className="flex size-full items-center justify-center bg-textPrimary/12 font-display text-4xl font-bold">
                      {element.number ?? element.label.charAt(0).toUpperCase()}
                    </span>
                  }
                />
                {on && (
                  <span aria-hidden="true" className="absolute inset-0 rounded-md ring-4 ring-accent ring-inset">
                    <span className="absolute top-1.5 right-1.5 flex size-7 items-center justify-center rounded-full bg-accent text-accentInk">
                      <Check size={16} strokeWidth={3} />
                    </span>
                  </span>
                )}
              </span>
              <span className="block text-sm font-semibold [overflow-wrap:anywhere]">{element.label}</span>
            </>
          )
          return (
            <li key={element.key}>
              {onTake ? (
                <button type="button" aria-pressed={on} aria-label={`${element.label}, ${line.title}`} onClick={() => toggle(element.key)} className="block w-full rounded-md text-left hover:bg-transparent">
                  {face}
                </button>
              ) : (
                face
              )}
            </li>
          )
        })}
      </ul>
      {onTake && (
        <div className="sticky bottom-3 mt-6 flex items-center gap-2 rounded-full bg-surface py-2 pr-2 pl-5 shadow-token-elevated ring-1 ring-ligneVerre">
          <p className="mr-auto text-sm" aria-live="polite">
            {chosen.length > 0 && (
              <>
                <span className="font-bold">
                  {chosen.length} choisi{chosen.length > 1 ? 's' : ''}
                </span>
                {price && <span className="text-textDim"> · ≈ {formaterEuros(price.montant)}</span>}
              </>
            )}
          </p>
          <button type="button" className="btn-discret" onClick={() => setKeys(all ? new Set() : new Set(line.elements.map((e) => e.key)))}>
            {all ? 'Tout enlever' : 'Tout choisir'}
          </button>
          <button type="button" className="btn-primaire" disabled={chosen.length === 0 || busy} onClick={() => onTake(chosen)}>
            <Plus size={16} strokeWidth={3} aria-hidden="true" />
            {chosen.length > 1 ? 'Je les ai' : 'Je l’ai'}
          </button>
        </div>
      )}
    </PanneauLateral>
  )
}
