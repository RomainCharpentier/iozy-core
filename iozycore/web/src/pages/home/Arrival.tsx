import { Fragment, useEffect, useMemo, useState, type CSSProperties } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowRight, Check, Loader2 } from 'lucide-react'
import { searchEntities } from '@/common/api/entities'
import { listAllOwnerships } from '@/common/api/ownerships'
import { ErrorBanner } from '@/common/components/ErrorBanner'
import { Jaquette } from '@/common/components/Jaquette'
import { useModifierCompte } from '@/common/hooks/usePreferencesCompte'
import { getEntityTypeVisual } from '@/common/lib/entityTypeVisuals'
import { mouvementReduit } from '@/common/lib/motion'
import { queryKeys } from '@/common/lib/queryKeys'
import type { EntityTypeDto } from '@/common/types/api'
import { SORT_STEP, stepPath } from '@/common/lib/arrivalSteps'
import { naviguerAvecVol } from '@/common/lib/volJaquette'
import { buildCards, type Card } from './sort/deck'
import { useKnownWorks } from './sort/useKnownWorks'

const TITLE = 'font-display text-[clamp(2.5rem,4.6vw,4.75rem)] leading-none font-bold tracking-[-0.04em] text-balance outline-none'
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

/** The first question of an account (lot 531): what one collects. The covers to sort follow the answer. */
export function ChooseCollections({ types, chosen, resumes, onCover }: { types: EntityTypeDto[]; chosen: string[]; /** An account that starts: the home page opens the sort again until it is done. */ resumes: boolean; /** The front cover of the last chosen category. */ onCover: (cover: string | null) => void }) {
  const navigate = useNavigate()
  const save = useModifierCompte()
  const [picked, setPicked] = useState(() => types.map((t) => t.code).filter((code) => chosen.includes(code)))
  const everything = { q: '', entityTypeId: undefined, tagId: undefined }
  // Only covers to look at: without them, the icon of the category stands alone.
  const catalogue = useQuery({ queryKey: queryKeys.entities.search(everything), queryFn: () => searchEntities(everything) })
  const ownerships = useQuery({ queryKey: queryKeys.allOwnerships, queryFn: listAllOwnerships })
  const known = useKnownWorks()
  const covers = useMemo(() => {
    const byType = new Map<string, Card[]>()
    // Every answer, or the fan would change under the eyes.
    if (known.isPending || catalogue.isPending || ownerships.isPending) return byType
    const owned = new Set(ownerships.data?.filter((o) => o.status === 'OWNED').map((o) => o.entityId))
    for (const type of types) {
      const [first, ...others] = buildCards([type], known.data ?? {}, catalogue.data ?? []).filter((card) => !card.entityId || !owned.has(card.entityId))
      // The first card of the pile stands in front: it flies there.
      if (others.length >= FAN.length - 1) byType.set(type.id, [others[0], first, others[1]])
    }
    return byType
  }, [known.data, known.isPending, catalogue.data, catalogue.isPending, ownerships.data, ownerships.isPending, types])

  // The page leaves first, then the choice is saved: saving it is what changes the page.
  const [leaving, setLeaving] = useState<string[] | null>(null)
  const { mutate } = save
  useEffect(() => {
    if (!leaving) return
    const timer = setTimeout(
      () =>
        mutate(
          { preferences: { collections: leaving, ...(resumes && leaving.length > 0 && { sorting: true }) } },
          // `replace`: "back" would only open the sort again.
          { onSuccess: () => navigate(leaving.length > 0 ? stepPath(SORT_STEP) : '/', { replace: leaving.length > 0 }), onError: () => setLeaving(null) },
        ),
      mouvementReduit() ? 0 : LEAVING_MS,
    )
    return () => clearTimeout(timer)
  }, [leaving, mutate, navigate, resumes])
  function leave() {
    const front = covers.get(types.find((t) => t.code === picked[0])!.id)?.[1]
    onCover(front?.cover ?? null)
    if (!front) return setLeaving(picked)
    const place = JSON.stringify(front.key)
    naviguerAvecVol(document.querySelector<HTMLElement>(`[data-devant=${place}]`), () => setLeaving(picked), `[data-carte=${place}] [data-face]`)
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
                  if (!on) onCover(fan[1]?.cover ?? null)
                }}
                className={`relative isolate flex h-full w-full flex-col gap-4 overflow-hidden rounded-[1.375rem] bg-surface p-4 text-left transition-colors after:pointer-events-none after:absolute after:inset-0 after:rounded-[1.375rem] after:ring-3 after:transition-shadow after:ring-inset lg:gap-6 lg:p-6 ${types.length <= TALL_CARDS ? 'lg:min-h-[min(56dvh,46rem)]' : ''} ${on ? 'after:ring-vive' : 'after:ring-transparent hover:bg-surface2'}`}
              >
                {fan.length === FAN.length && (
                  <span aria-hidden="true" className={`absolute inset-0 -z-10 transition-opacity duration-500 ${on ? 'opacity-45' : 'opacity-0'}`}>
                    <Jaquette src={fan[1].cover} className="h-full w-full scale-150 object-cover blur-2xl" repli={null} />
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
                  ) : known.isPending || catalogue.isPending || ownerships.isPending ? null : (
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

