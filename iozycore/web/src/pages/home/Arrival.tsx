import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowRight, Check, Loader2, Pencil } from 'lucide-react'
import { searchEntities } from '@/common/api/entities'
import { ErrorBanner } from '@/common/components/ErrorBanner'
import { Jaquette } from '@/common/components/Jaquette'
import { useModifierCompte } from '@/common/hooks/usePreferencesCompte'
import { NEWCOMER } from '@/common/hooks/useIdees'
import { coverImageUrlFrom } from '@/common/lib/coverImage'
import { getEntityTypeVisual } from '@/common/lib/entityTypeVisuals'
import { queryKeys } from '@/common/lib/queryKeys'
import type { EntityTypeDto } from '@/common/types/api'
import { CHOICE_STEP, stepPath } from '@/common/lib/arrivalSteps'
import type { Mine } from './composeHome'

const TITLE = 'font-display text-[clamp(2.5rem,4.6vw,4.75rem)] leading-none font-bold tracking-[-0.04em] text-balance outline-none'
/** Three covers, the middle one in front. */
const FAN = ['-rotate-8 translate-x-1/4 translate-y-2', 'z-10', 'rotate-8 -translate-x-1/4 translate-y-2']

/** The first question of an account (lot 531): what one collects. The next steps follow the answer. */
export function ChooseCollections({ types, chosen }: { types: EntityTypeDto[]; chosen: string[] }) {
  const navigate = useNavigate()
  const save = useModifierCompte()
  const [picked, setPicked] = useState(() => types.map((t) => t.code).filter((code) => chosen.includes(code)))
  const everything = { q: '', entityTypeId: undefined, tagId: undefined }
  // Only covers to look at: without them, the icon of the category stands alone.
  const catalogue = useQuery({ queryKey: queryKeys.entities.search(everything), queryFn: () => searchEntities(everything) })
  const covers = useMemo(() => {
    const byType = new Map<string, string[]>()
    for (const work of catalogue.data ?? []) {
      const cover = coverImageUrlFrom(work.attributes)
      const kept = byType.get(work.entityTypeId) ?? []
      if (cover && kept.length < FAN.length) byType.set(work.entityTypeId, [...kept, cover])
    }
    return byType
  }, [catalogue.data])

  function answer(collections: string[]) {
    save.mutate({ preferences: { collections } }, { onSuccess: () => navigate(collections.length > 0 ? stepPath(collections[0]) : '/') })
  }

  return (
    <section aria-label="Ton arrivée" className="flex flex-col gap-8">
      <h1 tabIndex={-1} className={TITLE}>
        Qu’est-ce que tu collectionnes ?
      </h1>
      <ul aria-label="Collections" className="grid grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fit,minmax(17rem,1fr))] lg:gap-5">
        {types.map((type) => {
          const on = picked.includes(type.code)
          const { icon: Icon, aspectClassName } = getEntityTypeVisual(type)
          const fan = covers.get(type.id) ?? []
          return (
            <li key={type.id} className="min-w-0">
              <button
                type="button"
                aria-pressed={on}
                onClick={() => setPicked(types.map((t) => t.code).filter((code) => (code === type.code ? !on : picked.includes(code))))}
                className={`relative flex h-full w-full flex-col gap-4 rounded-[1.375rem] p-4 text-left ring-3 ring-inset lg:gap-6 lg:p-6 ${on ? 'bg-surface2 ring-vive' : 'bg-surface ring-transparent hover:bg-surface2'}`}
              >
                <span aria-hidden="true" className="flex h-28 items-center justify-center lg:h-56">
                  {fan.length === FAN.length ? (
                    fan.map((cover, i) => (
                      <span key={cover} className={`relative w-2/5 max-w-32 shrink-0 overflow-hidden rounded-md bg-surface2 shadow-lg ${aspectClassName} ${FAN[i]}`}>
                        <Jaquette src={cover} className="h-full w-full object-cover" repli={null} />
                      </span>
                    ))
                  ) : (
                    <Icon className="size-14 text-textDim lg:size-20" strokeWidth={1.5} />
                  )}
                </span>
                <span className="flex items-center justify-between gap-2">
                  <span className="min-w-0 font-display text-lg leading-tight font-bold tracking-[-0.03em] break-words lg:text-2xl">{type.label}</span>
                  <span aria-hidden="true" className={`flex size-8 shrink-0 items-center justify-center rounded-full ${on ? 'bg-vive text-encreVive' : 'border-2 border-textPrimary/30'}`}>
                    {on && <Check size={18} strokeWidth={3} />}
                  </span>
                </span>
              </button>
            </li>
          )
        })}
      </ul>
      {save.error && (
        <div role="alert">
          <ErrorBanner message={`Ton choix n’a pas été enregistré : ${save.error.message}`} />
        </div>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" disabled={picked.length === 0 || save.isPending} onClick={() => answer(picked)} className="btn-primaire min-h-13 px-7 text-base">
          Continuer
          {save.isPending ? <Loader2 size={18} className="animate-spin" aria-hidden="true" /> : <ArrowRight size={18} aria-hidden="true" />}
        </button>
        {chosen.length === 0 && (
          <button type="button" disabled={save.isPending} onClick={() => answer([])} className="btn-discret min-h-13">
            Passer
          </button>
        )}
      </div>
    </section>
  )
}

/** Where one is among the chosen collections, with what is already in each. */
export function ArrivalSteps({ steps, current, mine }: { steps: EntityTypeDto[]; current: EntityTypeDto; mine: Mine[] }) {
  const next = steps[steps.findIndex((t) => t.id === current.id) + 1]
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <nav aria-label="Tes collections" className="defilement-discret flex max-w-full gap-2 overflow-x-auto p-0.5">
        {steps.map((type) => {
          const { icon: Icon } = getEntityTypeVisual(type)
          const here = type.id === current.id
          const count = mine.filter((work) => work.entityTypeId === type.id).length
          return (
            <Link
              key={type.id}
              to={stepPath(type.code)}
              aria-current={here ? 'step' : undefined}
              className={`flex min-h-11 shrink-0 items-center gap-2 rounded-full px-4.5 font-semibold whitespace-nowrap ${here ? 'bg-textPrimary text-background' : 'bg-surface hover:bg-surface2'}`}
            >
              <Icon size={17} aria-hidden="true" />
              {type.label}{' '}
              {count > 0 && <span className="tabular-nums opacity-70">{count}</span>}
            </Link>
          )
        })}
        <Link to={stepPath(CHOICE_STEP)} aria-label="Changer mes collections" className="btn-discret min-h-11 min-w-11 shrink-0">
          <Pencil size={17} aria-hidden="true" />
        </Link>
      </nav>
      {next ? (
        <Link to={stepPath(next.code)} className="btn-primaire ml-auto min-h-11 px-6">
          Suivant
          <ArrowRight size={18} aria-hidden="true" />
        </Link>
      ) : (
        // Too few works for the ideas: the home page would ask the same question again.
        <Link to={mine.length < NEWCOMER ? '/collection' : '/'} className="btn-primaire ml-auto min-h-11 px-6">
          Terminer
          <Check size={18} aria-hidden="true" />
        </Link>
      )}
    </div>
  )
}
