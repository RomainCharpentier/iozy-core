import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { ArrowRight, Loader2, Minus, Plus, Undo2 } from 'lucide-react'
import { ErrorBanner } from '@/common/components/ErrorBanner'
import { Couverture } from '@/common/components/Tuile'
import { registerWork } from '@/common/hooks/useRegister'
import { indicesDe } from '@/common/lib/indicesOeuvre'
import { isVolumeCount, MAX_VOLUMES } from '@/common/lib/volumeCount'
import type { Card } from './deck'

const ROUND = 'flex size-11 shrink-0 items-center justify-center rounded-full bg-surface2 hover:bg-textPrimary/15 disabled:opacity-40'

/** How many volumes one has of each series just kept, all at once. A series left without a number keeps its first volume. */
export function VolumesAsked({ series, onBack, onDone }: { series: Card[]; onBack: () => void; onDone: () => Promise<void> }) {
  const queryClient = useQueryClient()
  const [counts, setCounts] = useState<Record<string, string>>({})
  const [done, setDone] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const left = series.filter((card) => !done.includes(card.key))
  const textOf = (card: Card) => counts[card.key] ?? ''
  const wrong = (card: Card) => textOf(card) !== '' && !isVolumeCount(textOf(card))
  const set = (card: Card, text: string) => setCounts((all) => ({ ...all, [card.key]: text }))

  async function save() {
    setBusy(true)
    setError(null)
    for (const card of left) {
      try {
        if (Number(textOf(card)) > 1) await registerWork(card, Number(textOf(card)), queryClient)
        setDone((all) => [...all, card.key])
      } catch (failure) {
        setError(`${card.title} n’a pas été complété : ${(failure as Error).message}`)
        setBusy(false)
        return
      }
    }
    await onDone()
  }

  return (
    <form
      aria-label="Tes tomes"
      className="flex flex-col gap-7"
      onSubmit={(event) => {
        event.preventDefault()
        if (!busy && !left.some(wrong)) void save()
      }}
    >
      <h1 tabIndex={-1} className="arrivee font-display text-[clamp(2.25rem,4.2vw,4.5rem)] leading-none font-bold tracking-[-0.04em] outline-none">
        Combien de tomes ?
      </h1>
      <ul aria-label="Séries" className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,26rem),1fr))] gap-3">
        {left.map((card) => {
          const text = textOf(card)
          const total = indicesDe(card.attributes).totalVolumes
          const step = (by: number) => set(card, String(Math.min(MAX_VOLUMES, Math.max(1, (Number(text) || 0) + by))))
          return (
            <li key={card.key} className="flex items-center gap-4 rounded-[1.125rem] bg-surface p-3">
              <Couverture objet={{ titre: '', couverture: card.cover }} aspect="aspect-[7/10]" className="h-24 shrink-0 rounded-md" />
              <div className="min-w-0 flex-1">
                <h2 className="mb-2 font-display text-lg leading-tight font-bold tracking-[-0.03em] break-words">{card.title}</h2>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button type="button" onClick={() => step(-1)} disabled={Number(text) <= 1} aria-label={`Un tome de moins, ${card.title}`} className={ROUND}>
                    <Minus size={18} aria-hidden="true" />
                  </button>
                  <input
                    inputMode="numeric"
                    autoComplete="off"
                    aria-label={`Tomes de ${card.title}`}
                    aria-invalid={wrong(card)}
                    placeholder="?"
                    value={text}
                    onChange={(event) => set(card, event.target.value.replace(/\D/g, '').slice(0, 3))}
                    className="h-11 w-16 rounded-xl bg-surface2 text-center font-display text-xl font-bold tabular-nums placeholder:text-textDim"
                  />
                  <button type="button" onClick={() => step(1)} aria-label={`Un tome de plus, ${card.title}`} className={ROUND}>
                    <Plus size={18} aria-hidden="true" />
                  </button>
                  {total !== undefined && total > 1 && (
                    <button
                      type="button"
                      aria-pressed={Number(text) === total}
                      onClick={() => set(card, String(total))}
                      className={`h-11 rounded-full px-4 font-semibold whitespace-nowrap ${Number(text) === total ? 'bg-textPrimary text-background' : 'bg-surface2 hover:bg-textPrimary/15'}`}
                    >
                      Tous, {total}
                    </button>
                  )}
                </div>
              </div>
            </li>
          )
        })}
      </ul>
      {error && (
        <div role="alert">
          <ErrorBanner message={error} />
        </div>
      )}
      <div className="flex items-center gap-2">
        <button type="submit" disabled={busy || left.some(wrong)} className="btn-primaire min-h-13 px-7 text-base">
          Continuer
          {busy ? <Loader2 size={18} className="animate-spin" aria-hidden="true" /> : <ArrowRight size={18} aria-hidden="true" />}
        </button>
        {/* Once a series is written, going back could only take back its first volume. */}
        {done.length === 0 && (
          <button type="button" onClick={onBack} disabled={busy} aria-label="Revenir aux jaquettes" className="btn-discret min-h-13 min-w-13">
            <Undo2 size={20} aria-hidden="true" />
          </button>
        )}
      </div>
    </form>
  )
}
