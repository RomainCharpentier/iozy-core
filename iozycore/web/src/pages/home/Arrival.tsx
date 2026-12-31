import { Fragment, useEffect, useMemo, useState, type CSSProperties } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowRight, Check, Loader2, Pencil } from 'lucide-react'
import { searchEntities } from '@/common/api/entities'
import { listAllOwnerships } from '@/common/api/ownerships'
import { shelvesToPick } from '@/common/components/pickFromCatalogue/pickable'
import { ErrorBanner } from '@/common/components/ErrorBanner'
import { Jaquette } from '@/common/components/Jaquette'
import { useModifierCompte } from '@/common/hooks/usePreferencesCompte'
import { coverImageUrlFrom } from '@/common/lib/coverImage'
import { getEntityTypeVisual } from '@/common/lib/entityTypeVisuals'
import { mouvementReduit } from '@/common/lib/motion'
import { queryKeys } from '@/common/lib/queryKeys'
import type { EntityTypeDto } from '@/common/types/api'
import { CHOICE_STEP, END_STEP, stepPath } from '@/common/lib/arrivalSteps'
import { naviguerAvecVol } from '@/common/lib/volJaquette'
import { workKey } from '@/common/lib/workKey'
import type { Mine } from './composeHome'

const TITLE = 'font-display text-[clamp(2.5rem,4.6vw,4.75rem)] leading-none font-bold tracking-[-0.04em] text-balance outline-none'
/** A cover of the fan; `next`: the step after shows it too. */
interface Front {
  cover: string
  key: string
  next: boolean
}
/** Three covers, the middle one in front; the fan opens when its category is chosen. */
const FAN = ['-rotate-8 translate-x-[60%] translate-y-2', 'z-10', 'rotate-8 -translate-x-[60%] translate-y-2']
const FAN_OPEN = ['-rotate-14 translate-x-[54%] translate-y-4', 'z-10 -translate-y-3 scale-104', 'rotate-14 -translate-x-[54%] translate-y-4']
/** Past this many, the cards no longer share the height of the screen. */
const TALL_CARDS = 4
const LEAVING_MS = 300

/** When a thing takes its place, in the order of the page (see `arrivee`, index.css). */
function turn(i: number): CSSProperties {
  return { '--i': i } as CSSProperties
}

/** The first question of an account (lot 531): what one collects. The next steps follow the answer. */
export function ChooseCollections({ types, chosen, onCover }: { types: EntityTypeDto[]; chosen: string[]; /** The front cover of the first chosen category, and its key: it goes with the page to the next step. */ onCover: (front: { cover: string; key: string } | null) => void }) {
  const navigate = useNavigate()
  const save = useModifierCompte()
  const [picked, setPicked] = useState(() => types.map((t) => t.code).filter((code) => chosen.includes(code)))
  const everything = { q: '', entityTypeId: undefined, tagId: undefined }
  // Only covers to look at: without them, the icon of the category stands alone.
  const catalogue = useQuery({ queryKey: queryKeys.entities.search(everything), queryFn: () => searchEntities(everything) })
  const ownerships = useQuery({ queryKey: queryKeys.allOwnerships, queryFn: listAllOwnerships })
  const covers = useMemo(() => {
    const byType = new Map<string, Front[]>()
    // Both answers, or the fan would change under the eyes.
    if (!catalogue.data || ownerships.isPending) return byType
    // First what the next step shows: the front cover flies to its place there.
    const next = new Set(shelvesToPick(catalogue.data, ownerships.data ?? [], types).flatMap((shelf) => shelf.works))
    for (const work of [...next, ...catalogue.data.filter((other) => !next.has(other))]) {
      const cover = coverImageUrlFrom(work.attributes)
      const kept = byType.get(work.entityTypeId) ?? []
      if (cover && kept.length < FAN.length) byType.set(work.entityTypeId, [...kept, { cover, key: workKey(work), next: next.has(work) }])
    }
    return byType
  }, [catalogue.data, ownerships.data, ownerships.isPending, types])

  // The page leaves first, then the choice is saved: saving it is what changes the page.
  const [leaving, setLeaving] = useState<string[] | null>(null)
  const { mutate } = save
  useEffect(() => {
    if (!leaving) return
    const timer = setTimeout(
      () =>
        mutate(
          { preferences: { collections: leaving } },
          { onSuccess: () => navigate(leaving.length > 0 ? stepPath(leaving[0]) : '/'), onError: () => setLeaving(null) },
        ),
      mouvementReduit() ? 0 : LEAVING_MS,
    )
    return () => clearTimeout(timer)
  }, [leaving, mutate, navigate])
  function leave() {
    const front = covers.get(types.find((t) => t.code === picked[0])!.id)?.[1]
    onCover(front ?? null)
    if (!front?.next) return setLeaving(picked)
    const place = JSON.stringify(front.key)
    naviguerAvecVol(document.querySelector<HTMLElement>(`[data-devant=${place}]`), () => setLeaving(picked), `[data-oeuvre=${place}] [data-face]`)
  }
  const gone = `transition-[opacity,scale] duration-300 ${leaving ? 'opacity-0' : ''}`

  return (
    <section aria-label="Ton arrivée" className="flex flex-col gap-8">
      <h1 tabIndex={-1} className={`${TITLE} ${gone}`}>
        {['Qu’est-ce', 'que', 'tu', 'collectionnes ?'].map((word, i) => (
          <Fragment key={word}>
            <span className="arrivee inline-block" style={turn(i)}>
              {word}
            </span>{' '}
          </Fragment>
        ))}
      </h1>
      <ul aria-label="Collections" className="grid grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fit,minmax(17rem,1fr))] lg:gap-5">
        {types.map((type, place) => {
          const on = picked.includes(type.code)
          const { icon: Icon, aspectClassName } = getEntityTypeVisual(type)
          const fan = covers.get(type.id) ?? []
          return (
            <li key={type.id} className={`arrivee min-w-0 transition-[opacity,scale] duration-250 ${leaving ? (on ? 'opacity-0 delay-50' : 'scale-95 opacity-0') : ''}`} style={turn(3 + place * 2)}>
              <button
                type="button"
                aria-pressed={on}
                onClick={() => {
                  setPicked(types.map((t) => t.code).filter((code) => (code === type.code ? !on : picked.includes(code))))
                  if (!on) onCover(fan[1] ?? null)
                }}
                className={`relative isolate flex h-full w-full flex-col gap-4 overflow-hidden rounded-[1.375rem] bg-surface p-4 text-left transition-colors after:pointer-events-none after:absolute after:inset-0 after:rounded-[1.375rem] after:ring-3 after:transition-shadow after:ring-inset lg:gap-6 lg:p-6 ${types.length <= TALL_CARDS ? 'lg:min-h-[min(56dvh,46rem)]' : ''} ${on ? 'after:ring-vive' : 'after:ring-transparent hover:bg-surface2'}`}
              >
                {fan.length > 0 && (
                  <span aria-hidden="true" className={`absolute inset-0 -z-10 transition-opacity duration-500 ${on ? 'opacity-45' : 'opacity-0'}`}>
                    <Jaquette src={(fan[1] ?? fan[0]).cover} className="h-full w-full scale-150 object-cover blur-2xl" repli={null} />
                    <span className="absolute inset-0 bg-linear-to-t from-surface via-surface/60 to-transparent" />
                  </span>
                )}
                <span aria-hidden="true" className={`flex h-28 items-center justify-center lg:h-auto lg:min-h-56 lg:flex-1`}>
                  {fan.length === FAN.length ? (
                    fan.map(({ cover, key }, i) => (
                      <span key={cover} data-devant={i === 1 ? key : undefined} style={turn(2 + place + i * 2)} className={`arrivee relative w-[46%] max-w-32 shrink-0 overflow-hidden rounded-md bg-surface2 shadow-lg transition-[rotate,translate,scale] duration-500 ease-[cubic-bezier(0.3,1.6,0.5,1)] lg:w-[min(46%,24dvh)] lg:max-w-none ${aspectClassName} ${(on ? FAN_OPEN : FAN)[i]}`}>
                        <Jaquette src={cover} className="h-full w-full object-cover" repli={null} />
                      </span>
                    ))
                  ) : catalogue.isPending || ownerships.isPending ? null : (
                    <Icon className="size-14 text-textDim lg:size-20" strokeWidth={1.5} />
                  )}
                </span>
                <span className="flex items-center justify-between gap-2">
                  <span className="min-w-0 font-display text-lg leading-tight font-bold tracking-[-0.03em] break-words lg:text-2xl">{type.label}</span>
                  <span aria-hidden="true" className={`flex size-8 shrink-0 items-center justify-center rounded-full transition-colors ${on ? 'bg-vive text-encreVive' : 'border-2 border-textPrimary/30'}`}>
                    <Check size={18} strokeWidth={3} className={`transition-[scale] duration-300 ease-[cubic-bezier(0.3,2,0.6,1)] ${on ? '' : 'scale-0'}`} />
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
      <div className={`flex flex-wrap items-center gap-3 ${gone}`}>
        <button type="button" disabled={picked.length === 0 || !!leaving} onClick={leave} className="btn-primaire min-h-13 px-7 text-base">
          Continuer
          {save.isPending ? <Loader2 size={18} className="animate-spin" aria-hidden="true" /> : <ArrowRight size={18} aria-hidden="true" />}
        </button>
        {chosen.length === 0 && (
          <button type="button" disabled={!!leaving} onClick={() => setLeaving([])} className="btn-discret min-h-13">
            Passer
          </button>
        )}
      </div>
    </section>
  )
}

const showStep = (link: HTMLElement | null) => link?.scrollIntoView?.({ block: 'nearest', inline: 'center' })

/** Where one is among the chosen collections, with what is already in each. */
export function ArrivalSteps({ steps, current, mine }: { steps: EntityTypeDto[]; current: EntityTypeDto; mine: Mine[] }) {
  const next = steps[steps.findIndex((t) => t.id === current.id) + 1]
  return (
    <div className="flex items-center justify-between gap-3">
      <nav aria-label="Tes collections" className="defilement-discret flex min-w-0 gap-2 overflow-x-auto p-0.5">
        {steps.map((type) => {
          const { icon: Icon } = getEntityTypeVisual(type)
          const here = type.id === current.id
          const count = mine.filter((work) => work.entityTypeId === type.id).length
          return (
            <Link
              key={type.id}
              to={stepPath(type.code)}
              // On a phone the row scrolls: the category one is in stays in sight.
              ref={here ? showStep : undefined}
              aria-current={here ? 'step' : undefined}
              className={`flex min-h-11 shrink-0 items-center gap-2 rounded-full px-4.5 font-semibold whitespace-nowrap ${here ? 'bg-textPrimary text-background' : 'bg-surface hover:bg-surface2'}`}
            >
              <Icon size={17} aria-hidden="true" />
              {type.label}{' '}
              {count > 0 && (
                <span key={count} className="entree-douce tabular-nums opacity-70">
                  {count}
                </span>
              )}
            </Link>
          )
        })}
        <Link to={stepPath(CHOICE_STEP)} aria-label="Changer mes collections" className="btn-discret min-h-11 min-w-11 shrink-0">
          <Pencil size={17} aria-hidden="true" />
        </Link>
      </nav>
      {next ? (
        <Link to={stepPath(next.code)} className="btn-primaire ml-auto min-h-11 shrink-0 px-6">
          Suivant
          <ArrowRight size={18} aria-hidden="true" />
        </Link>
      ) : (
        <Link to={mine.length === 0 ? '/collection' : stepPath(END_STEP)} className="btn-primaire ml-auto min-h-11 shrink-0 px-6">
          Terminer
          <Check size={18} aria-hidden="true" />
        </Link>
      )}
    </div>
  )
}
