import { useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { useModifierCompte } from '@/common/hooks/usePreferencesCompte'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Bookmark, Check, Loader2, Plus, Undo2, X } from 'lucide-react'
import { searchEntities } from '@/common/api/entities'
import { listDismissedIdeas } from '@/common/api/home'
import { listWishlist } from '@/common/api/wishlist'
import { ErrorBanner } from '@/common/components/ErrorBanner'
import { Jaquette } from '@/common/components/Jaquette'
import { END_STEP, stepPath } from '@/common/lib/arrivalSteps'
import { comparableText } from '@/common/lib/comparableText'
import { coverImageUrlFrom } from '@/common/lib/coverImage'
import { creatorFrom } from '@/common/lib/creatorInfo'
import { mouvementReduit } from '@/common/lib/motion'
import { queryKeys } from '@/common/lib/queryKeys'
import { collecteParTome } from '@/common/lib/typeDeCollection'
import { workKey } from '@/common/lib/workKey'
import type { EntityTypeDto } from '@/common/types/api'
import type { Mine } from '../composeHome'
import { buildCards, largeCover, nextCards, withFound, type Answer, type Card } from './deck'
import { useAnswers } from './useAnswers'
import { useKnownWorks } from './useKnownWorks'
import { VolumesAsked } from './VolumesAsked'

/** The card on top, and the two waiting under it: their covers are loaded before their turn. */
const PILE = 3
/** How far a card must go, in pixels; a quick flick needs less. */
const FAR = 110
const FLICK = 45
const FLICK_MS = 260
const KEYS: Record<string, Answer> = { ArrowLeft: 'no', ArrowRight: 'have', ArrowUp: 'want' }
const PULLS = { have: '--have', want: '--want', no: '--no' } as const
const UNDER = ['', 'rotate-[3.5deg] scale-94 brightness-72 -z-10', '-rotate-4 scale-90 brightness-50 -z-20']
const EVERYTHING = { q: '', entityTypeId: undefined, tagId: undefined }

/** Which way a pull goes: up wins when it is mostly up. */
function pullOf(x: number, y: number): { answer: Answer; length: number } {
  return -y > Math.abs(x) ? { answer: 'want', length: -y } : { answer: x > 0 ? 'have' : 'no', length: Math.abs(x) }
}

/**
 * The first works of an account (lot 540): one cover at a time, thrown to the
 * right (mine), up (wanted) or to the left (not for me). It opens on works
 * everybody knows, then goes by what is close to the kept ones, and stops
 * whenever one wants. The shelf at the bottom fills meanwhile.
 */
export function SortWorks({ types, mine, unfinished, onCover }: { types: EntityTypeDto[]; mine: Mine[]; /** The arrival of an account, not over yet. */ unfinished: boolean; /** The cover on top colours the page. */ onCover: (cover: string | null) => void }) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { mutateAsync: saveAccount } = useModifierCompte()
  const known = useKnownWorks()
  const catalogue = useQuery({ queryKey: queryKeys.entities.search(EVERYTHING), queryFn: () => searchEntities(EVERYTHING) })
  const wishes = useQuery({ queryKey: queryKeys.wishlist.all, queryFn: listWishlist })
  const dismissed = useQuery({ queryKey: queryKeys.home.dismissed, queryFn: listDismissedIdeas, staleTime: 0, gcTime: 0 })
  const [table, setTable] = useState<Card[]>([])
  const [asking, setAsking] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const root = useRef<HTMLElement>(null)
  const { answers, found, error, answer, takeBack, settled, refresh } = useAnswers((card) => {
    setTable((cards) => [card, ...cards.filter((other) => other.key !== card.key)].slice(0, PILE))
    setAsking(false)
  })

  const wished = useMemo(() => {
    const ids = new Set(wishes.data?.map((wish) => wish.entityId))
    return (catalogue.data ?? []).filter((work) => ids.has(work.id))
  }, [wishes.data, catalogue.data])
  const cards = useMemo(() => {
    const mineIds = new Set(mine.map((work) => work.entityId))
    const wishedIds = new Set(wished.map((work) => work.id))
    // A work of mine may have another title in the list: the catalogue tells which one it is.
    const settledKeys = new Set([...mine, ...wished].map(workKey))
    const refused = new Set(dismissed.data?.map(comparableText))
    return withFound(buildCards(types, known.data ?? {}, catalogue.data ?? []), found).filter(
      (card) => !settledKeys.has(card.key) && !refused.has(comparableText(card.title)) && !(card.entityId && (mineIds.has(card.entityId) || wishedIds.has(card.entityId))),
    )
  }, [types, known.data, catalogue.data, found, mine, wished, dismissed.data])

  const waiting = known.isPending || catalogue.isPending || wishes.isPending || dismissed.isPending
  const pile = waiting ? [] : nextCards(cards, answers, table, PILE)
  const top = pile[0]
  const kept = (given: Answer) => answers.filter((a) => a.answer === given).map((a) => a.card).reverse()
  const have = kept('have')
  const want = kept('want')
  // The collection can be read again meanwhile: what was just kept counts once.
  const before = mine.filter((work) => !have.some((card) => card.key === workKey(work)))
  const wishedBefore = wished.filter((work) => !want.some((card) => card.key === workKey(work)))
  // Kept before a break, and still at the first volume: asked with the others.
  const single = new Set(unfinished ? before.filter((work) => work.ownedCount === 1).map((work) => work.entityId) : [])
  const series = [...buildCards(types, {}, (catalogue.data ?? []).filter((work) => single.has(work.id))), ...[...have].reverse()].filter((card) => collecteParTome(card.type.code))

  const cover = top?.cover ?? null
  useEffect(() => onCover(cover), [cover, onCover])
  useEffect(() => {
    if (asking) root.current?.querySelector('h1')?.focus({ preventScroll: true })
  }, [asking])

  function pull(x = 0, y = 0) {
    const { answer: towards, length } = pullOf(x, y)
    for (const [side, name] of Object.entries(PULLS)) root.current?.style.setProperty(name, String(side === towards ? Math.min(1, length / FAR) : 0))
  }

  function give(given: Answer) {
    if (!top || asking || leaving) return
    const image = root.current?.querySelector<HTMLImageElement>('[data-carte] img')
    const from = image?.getBoundingClientRect()
    const copy = image?.cloneNode() as HTMLImageElement | undefined
    flushSync(() => {
      answer(top, given)
      setTable(pile.slice(1))
    })
    pull()
    if (copy && from) throwCover(copy, from, given === 'no' ? null : root.current?.querySelector(`[data-range=${JSON.stringify(top.key)}]`))
  }
  const last = answers.at(-1)

  async function leave() {
    setLeaving(true)
    await settled()
    refresh()
    // The next page counts what one has: it must be read again first.
    await queryClient.refetchQueries({ queryKey: queryKeys.works.list })
    // Refused, the sort would only open once more.
    if (unfinished) await saveAccount({ preferences: { sorting: false } }).catch(() => {})
    navigate(have.length + before.length > 0 ? stepPath(END_STEP) : want.length > 0 ? '/collection' : '/')
  }
  function stop() {
    if (series.length > 0) setAsking(true)
    else void leave()
  }

  // No card left: the deck ends by itself.
  const empty = !waiting && !top && !asking && !leaving
  const act = useRef({ give, stop, takeBack, last, busy: asking || leaving })
  useEffect(() => {
    act.current = { give, stop, takeBack, last, busy: asking || leaving }
  })
  useEffect(() => {
    if (empty) act.current.stop()
  }, [empty])
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const { busy, last: before } = act.current
      if (busy || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return
      if (KEYS[event.key]) {
        event.preventDefault()
        act.current.give(KEYS[event.key])
      } else if (event.key === 'Backspace' && before) {
        event.preventDefault()
        act.current.takeBack(before.card)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  if (asking) {
    return (
      <section ref={root} data-plein-ecran="" aria-label="Ton arrivée" className="py-8 lg:py-12">
        <VolumesAsked series={series} onBack={() => setAsking(false)} onDone={leave} />
      </section>
    )
  }

  const creator = top && creatorFrom(top.attributes)
  return (
    <section ref={root} data-plein-ecran="" aria-label="Ton arrivée" aria-busy={waiting || leaving} className="flex h-dvh min-h-[30rem] flex-col gap-3 overflow-x-clip pt-4 pb-4 lg:pt-6">
      <div className="grid min-h-0 flex-1 grid-cols-3 grid-rows-[minmax(0,1fr)_auto_auto] items-center justify-items-center gap-x-4 gap-y-2.5 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] md:grid-rows-[auto_minmax(0,1fr)_auto] md:gap-x-[clamp(1rem,4vw,5rem)]">
        <div className="relative isolate col-span-3 h-full max-h-[860px] w-[min(64vw,50vh)] [container-type:size] md:col-span-1 md:col-start-2 md:row-start-2">
          {pile.map((card, i) => (
            <TopCard key={card.key} card={card} place={i} onPull={pull} onGive={give} />
          ))}
          {waiting && <div className="squelette absolute inset-0 m-auto aspect-[2/3] h-full max-w-full rounded-2xl" />}
        </div>
        <div aria-live="polite" className="col-span-3 min-h-16 max-w-full text-center md:row-start-3 md:min-h-20">
          <h1 tabIndex={-1} className="line-clamp-2 pb-1 font-display text-[clamp(1.5rem,2.3vw,2.5rem)] leading-[1.05] font-bold tracking-[-0.035em] text-balance outline-none">
            {top?.title ?? <span className="sr-only">Ta collection</span>}
          </h1>
          {creator && <p className="truncate text-textDim">{creator}</p>}
        </div>
        <AnswerButton side="no" label="Pas pour moi" onClick={() => give('no')} disabled={!top || leaving} className="md:col-start-1 md:row-start-2 md:justify-self-end">
          <X size={27} aria-hidden="true" />
        </AnswerButton>
        <AnswerButton side="want" label="Je le veux" onClick={() => give('want')} disabled={!top || leaving} className="md:col-start-2 md:row-start-1 md:flex-row">
          <Bookmark size={25} aria-hidden="true" />
        </AnswerButton>
        <AnswerButton side="have" label="Je l’ai" onClick={() => give('have')} disabled={!top || leaving} className="md:col-start-3 md:row-start-2 md:justify-self-start">
          <Plus size={28} aria-hidden="true" />
        </AnswerButton>
      </div>

      {error && (
        <div role="alert">
          <ErrorBanner message={error} />
        </div>
      )}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-[1.375rem] bg-surface p-3 md:flex-nowrap md:gap-x-7 md:px-5 md:py-3.5">
        <Shelf title="Chez toi" count={have.length + before.length} className="flex-1" kept={have} before={before.map((work) => ({ key: workKey(work), cover: work.cover }))} onTake={takeBack} />
        <Shelf title="Envies" count={want.length + wishedBefore.length} className="max-w-[36%]" kept={want} before={wishedBefore.map((work) => ({ key: workKey(work), cover: coverImageUrlFrom(work.attributes) }))} onTake={takeBack} />
        <div className="flex w-full shrink-0 items-center justify-between gap-2 md:w-auto">
          <button type="button" onClick={() => last && takeBack(last.card)} disabled={!last || leaving} aria-label="Revenir en arrière" className="flex size-12 items-center justify-center rounded-full bg-surface2 hover:bg-textPrimary/15 disabled:opacity-35">
            <Undo2 size={20} aria-hidden="true" />
          </button>
          <button type="button" onClick={stop} disabled={waiting || leaving} className="btn-primaire min-h-12 px-6 text-base">
            Terminer
            {leaving ? <Loader2 size={18} className="animate-spin" aria-hidden="true" /> : <Check size={18} aria-hidden="true" />}
          </button>
        </div>
      </div>
    </section>
  )
}

/** One card of the pile; the one on top follows the pointer. */
function TopCard({ card, place, onPull, onGive }: { card: Card; place: number; onPull: (x?: number, y?: number) => void; onGive: (answer: Answer) => void }) {
  const [ratio, setRatio] = useState(2 / 3)
  const start = useRef<{ x: number; y: number; at: number } | null>(null)

  function move(event: PointerEvent<HTMLDivElement>) {
    if (!start.current) return
    const x = event.clientX - start.current.x
    // Down is no answer: the card hardly follows.
    const y = Math.min(40, event.clientY - start.current.y)
    event.currentTarget.style.transform = `translate(${x}px, ${y}px) rotate(${x / 22}deg)`
    onPull(x, y)
  }
  function release(event: PointerEvent<HTMLDivElement>, cancelled = false) {
    if (!start.current) return
    const { x, y, at } = start.current
    start.current = null
    const { answer, length } = pullOf(event.clientX - x, event.clientY - y)
    if (!cancelled && length > (event.timeStamp - at < FLICK_MS ? FLICK : FAR)) return onGive(answer)
    delete event.currentTarget.dataset.held
    event.currentTarget.style.transform = ''
    onPull()
  }

  return (
    <div
      data-carte={place === 0 ? card.key : undefined}
      aria-hidden="true"
      style={{ '--r': ratio } as CSSProperties}
      className={`absolute inset-0 m-auto grid touch-none place-items-center transition-[transform,rotate,scale,filter] duration-280 ease-[cubic-bezier(0.3,1.4,0.5,1)] select-none data-held:transition-none motion-reduce:transition-none ${place === 0 ? 'cursor-grab active:cursor-grabbing' : `pointer-events-none ${UNDER[place]}`}`}
      onPointerDown={(event) => {
        if (event.button !== 0) return
        start.current = { x: event.clientX, y: event.clientY, at: event.timeStamp }
        event.currentTarget.setPointerCapture(event.pointerId)
        event.currentTarget.dataset.held = ''
      }}
      onPointerMove={move}
      onPointerUp={release}
      onPointerCancel={(event) => release(event, true)}
    >
      <span data-face="" className="pointer-events-none block aspect-(--r) w-[min(100cqw,100cqh*var(--r))] overflow-hidden rounded-[0.875rem] bg-surface2 shadow-[0_22px_50px_#0007]">
        <Jaquette
          src={card.cover && largeCover(card.cover)}
          secours={card.cover}
          loading="eager"
          onShape={setRatio}
          className="h-full w-full object-cover"
          repli={<span className="flex h-full items-center justify-center p-6 text-center font-display text-2xl leading-tight font-bold break-words">{card.title}</span>}
        />
      </span>
    </div>
  )
}

/** An answer: neutral, it fills as the card comes its way. */
function AnswerButton({ side, label, className, children, onClick, disabled }: { side: Answer; label: string; className: string; children: ReactNode; onClick: () => void; disabled: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      style={{ '--p': `var(${PULLS[side]}, 0)` } as CSSProperties}
      className={`group flex min-h-11 scale-[calc(1+var(--p)*0.22)] flex-col items-center gap-1.5 rounded-3xl px-2 py-1 text-sm font-semibold transition-[scale] duration-150 disabled:opacity-40 motion-reduce:transition-none md:text-base ${className}`}
    >
      <span className={`flex items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--color-textPrimary)_calc(12%_+_var(--p)*88%),var(--color-surface))] text-[color-mix(in_srgb,var(--color-background)_calc(var(--p)*100%),var(--color-textPrimary))] group-hover:ring-2 group-hover:ring-textPrimary/30 ${side === 'want' ? 'size-14.5 md:size-13' : 'size-14.5 md:size-16'}`}>
        {children}
      </span>
      {label}
    </button>
  )
}

const SPINE = 'h-13 shrink-0 overflow-hidden rounded-[0.3125rem] md:h-19.5'

/** What is kept, last first: a cover of this visit goes back to the pile when clicked. */
function Shelf({ title, count, kept, before, className, onTake }: { title: string; count: number; kept: Card[]; before: { key: string; cover: string | null }[]; className: string; onTake: (card: Card) => void }) {
  const repli = <span className="block h-full w-9 bg-surface2 md:w-13" />
  return (
    <section aria-label={title} className={`flex min-w-0 flex-col gap-2 ${className}`}>
      <h2 className="text-sm font-semibold whitespace-nowrap text-textDim md:text-[0.9375rem]">
        {title} {count > 0 && <span className="text-textPrimary tabular-nums">{count}</span>}
      </h2>
      <div className="defilement-discret flex gap-2 overflow-x-auto">
        {kept.map((card) => (
          <button key={card.key} type="button" data-range={card.key} onClick={() => onTake(card)} aria-label={`Revoir ${card.title}`} className={SPINE}>
            <Jaquette src={card.cover} loading="eager" className="h-full w-auto" repli={repli} />
          </button>
        ))}
        {before
          .filter((work) => !kept.some((card) => card.key === work.key))
          .map((work) => (
            <span key={work.key} className={SPINE}>
              <Jaquette src={work.cover} className="h-full w-auto" repli={repli} />
            </span>
          ))}
        {count === 0 && <span className={`${SPINE} w-9 border-2 border-dashed border-textPrimary/25 md:w-13`} />}
      </div>
    </section>
  )
}

/** The cover leaves the pile: to its place on the shelf, or off the screen. */
function throwCover(copy: HTMLImageElement, from: DOMRect, target: Element | null | undefined) {
  if (mouvementReduit() || typeof copy.animate !== 'function') return
  copy.className = ''
  copy.setAttribute('aria-hidden', 'true')
  Object.assign(copy.style, {
    position: 'fixed', left: `${from.left}px`, top: `${from.top}px`, width: `${from.width}px`, height: `${from.height}px`,
    maxWidth: 'none', objectFit: 'cover', borderRadius: '12px', zIndex: '50', pointerEvents: 'none', transformOrigin: target ? '0 0' : '50% 50%',
  })
  document.body.append(copy)
  const to = target?.getBoundingClientRect()
  // Its cover may not be there yet: then only its height is known.
  const width = to && (to.width > 4 ? to.width : (to.height * from.width) / from.height)
  const flight =
    to && width
      ? copy.animate([{ transform: 'none' }, { transform: `translate(${to.left - from.left}px, ${to.top - from.top}px) scale(${width / from.width}, ${to.height / from.height})` }], { duration: 430, easing: 'cubic-bezier(0.3, 0.8, 0.3, 1)' })
      : copy.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(-${from.right}px, 60px) rotate(-22deg)`, opacity: 0.4 }], { duration: 320, easing: 'ease-in' })
  const end = () => copy.remove()
  flight.finished.then(end, end)
}
