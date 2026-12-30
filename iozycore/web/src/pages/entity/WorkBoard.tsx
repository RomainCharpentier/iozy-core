import { useEffect, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode, type RefObject } from 'react'
import { Eye, Heart, ListChecks, Plus, Trash2 } from 'lucide-react'
import { Jaquette } from '@/common/components/Jaquette'
import { gradientFor } from '@/common/theme/gradient'
import type { WorkElementDto } from '@/common/types/api'
import { asNumbers, editionLabel, type GesteJeLAi } from './elementsOeuvre'
import { plageDeTomes } from './etages'
import { useFadeChangedTiles } from './useFadeChangedTiles'

/** How many optional elements not owned show before the "see the others" button. */
const FIRST_OPTIONAL = 21

/**
 * The top of the page of a work (owner, 2026-12-29): one large cover, and
 * beside it the title, the count, what can be done, and every element.
 *
 * <h2>Choose, then act</h2>
 * A click on an element chooses it: its cover stands on the left and the row
 * above the grid acts on it. Nothing is registered by the grid itself. The next
 * missing one is chosen from the start. Pointing at an element only shows its cover.
 *
 * <h2>The grid follows the number of elements</h2>
 * Large covers for a short series, smaller ones for a longer one, numbers past
 * forty-eight.
 */
export function WorkBoard({
  title,
  pieces,
  whole = null,
  shape,
  workCover,
  coverRef,
  head,
  children,
  aside,
  question,
  readOnly,
  busy,
  editions = [],
  edition = null,
  onEdition,
  gestureOf,
  onOwn,
  onOwnMany,
  setAside,
  isWanted,
  onWant,
  onWantMany,
  onSee,
  onRemove,
  canRemove,
}: {
  title: string
  /** What the grid shows; empty for a single object. */
  pieces: WorkElementDto[]
  /** The work as one object, chosen from the start while it is not owned. */
  whole?: WorkElementDto | null
  /** Aspect class of the type, or null: the whole cover. */
  shape: string | null
  workCover: string | null
  coverRef: RefObject<HTMLElement | null>
  /** The title and the count. */
  head: ReactNode
  /** What follows the grid, in the same column. */
  children?: ReactNode
  /** Under the large cover, after the grid on a phone. */
  aside?: ReactNode
  /** What the last gesture asks before it runs (which console): it takes the place of the actions. */
  question?: ReactNode
  /** A visitor: elements of the catalog, nobody's collection. */
  readOnly: boolean
  /** Keys of the elements whose gesture is running. */
  busy: ReadonlySet<string>
  /** The editions of the work, and the one the grid shows; a single one gives nothing to choose. */
  editions?: string[]
  edition?: string | null
  onEdition?: (edition: string) => void
  gestureOf: (element: WorkElementDto) => GesteJeLAi
  onOwn: (element: WorkElementDto) => void
  /** Given, several numbered elements can be chosen at once. */
  onOwnMany?: (numbers: number[]) => Promise<unknown>
  /** Keys set aside with "Pas ce tome": never the one proposed. */
  setAside?: ReadonlySet<string>
  isWanted: (element: WorkElementDto) => boolean
  onWant: (element: WorkElementDto) => void
  onWantMany?: (numbers: number[]) => void
  onSee?: (element: WorkElementDto) => void
  onRemove: (element: WorkElementDto) => void
  canRemove: (element: WorkElementDto) => boolean
}) {
  /** The keys chosen by hand; null: the next missing element. */
  const [picked, setPicked] = useState<string[] | null>(null)
  const [several, setSeveral] = useState(false)
  const [pointed, setPointed] = useState<string | null>(null)
  const [removing, setRemoving] = useState(false)
  const [adding, setAdding] = useState(false)
  const [showAll, setShowAll] = useState(false)
  const anchor = useRef<string | null>(null)
  const grid = useRef<HTMLUListElement>(null)
  useFadeChangedTiles(grid, pieces)

  const missing = (e: WorkElementDto) => e.state === 'MISSING' || e.state === 'WANTED'
  const all = whole && !pieces.includes(whole) ? [whole, ...pieces] : pieces
  const next = readOnly ? undefined : whole && whole.state !== 'OWNED' ? whole : pieces.find((e) => missing(e) && !setAside?.has(e.key))
  const byHand = all.filter((e) => picked?.includes(e.key))
  const chosen = byHand.length > 0 ? byHand : next ? [next] : []
  const one = chosen.length === 1 ? chosen[0] : null
  const numbers = chosen.map((e) => e.number).filter((n) => n !== null)
  const selectable = !!onOwnMany && pieces.filter((e) => e.number !== null && e.state !== 'OWNED').length > 1

  function choose(keys: string[] | null) {
    setPicked(keys)
    setRemoving(false)
  }

  useEffect(() => {
    if (!picked) return
    const onKey = (event: KeyboardEvent) => {
      // The popup of a volume closes on Escape too, and gives the focus back to the one chosen.
      if (event.key !== 'Escape' || event.defaultPrevented || document.querySelector('[role="dialog"]')) return
      setPicked(null)
      setSeveral(false)
      setRemoving(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [picked])

  function pick(element: WorkElementDto, event: MouseEvent) {
    const range = selectable && (several || event.shiftKey)
    if (!range) {
      anchor.current = element.key
      // A second click gives it back: the only way to the whole work again on a phone.
      return choose(picked?.length === 1 && picked[0] === element.key ? null : [element.key])
    }
    const free = (e: WorkElementDto) => e.number !== null && e.state !== 'OWNED'
    if (!free(element)) return
    const before = chosen.filter(free).map((e) => e.key)
    if (before.includes(element.key) && before.length > 1) return choose(before.filter((key) => key !== element.key))
    const from = pieces.findIndex((e) => e.key === (anchor.current ?? before[0]))
    const to = pieces.indexOf(element)
    const between = pieces.slice(Math.min(from < 0 ? to : from, to), Math.max(from, to) + 1).filter(free)
    anchor.current = element.key
    choose([...new Set([...before, ...between.map((e) => e.key)])])
  }

  function restart() {
    anchor.current = null
    setSeveral(false)
    choose(null)
  }

  async function ownChosen() {
    if (one) {
      onOwn(one)
      return restart()
    }
    setAdding(true)
    try {
      await onOwnMany?.(numbers)
    } finally {
      setAdding(false)
      restart()
    }
  }

  const covered = one ?? chosen.at(-1) ?? null
  const shown = all.find((e) => e.key === pointed) ?? covered
  const dense = asNumbers(pieces)
  const optional = pieces.filter((e) => e.optional && e.state !== 'OWNED')
  const folded = new Set(showAll ? [] : optional.slice(FIRST_OPTIONAL).map((e) => e.key))
  const drawn = pieces.filter((e) => !folded.has(e.key))
  const labelOf = (e: WorkElementDto) => (e.key === whole?.key ? title : e.label)

  return (
    <div className="grid grid-cols-1 items-start gap-x-[50px] gap-y-5 md:grid-cols-[clamp(280px,29vw,390px)_minmax(0,1fr)]">
      {/* On a phone the two blocks of this column part: the cover first, the rest after the grid. */}
      <div className="contents md:flex md:flex-col md:gap-6">
        <div className="flex flex-col gap-3">
          <LargeCover
            coverRef={coverRef}
            src={covered?.coverImageUrl ?? workCover}
            pointed={shown !== covered ? (shown?.coverImageUrl ?? workCover) : null}
            workCover={workCover}
            title={title}
          />
          {dense && shown && <p className="hidden text-corps font-semibold text-textPrimary md:block">{shown.label}</p>}
        </div>
        {aside && <div className="order-3 md:order-none">{aside}</div>}
      </div>

      <div data-colonne-fiche="" className="order-2 flex min-w-0 flex-col gap-5 md:order-none">
        {head}
        {question ??
          (chosen.length > 0 && !readOnly && (
            <div
              role="group"
              aria-label="Actions"
              // The next one takes the place of the one just registered: a double click must not take it too.
              onClickCapture={(event) => event.detail > 1 && event.stopPropagation()}
              className="flex flex-wrap items-center gap-x-3.5 gap-y-3 max-md:sticky max-md:top-2 max-md:z-[31] max-md:-mx-2 max-md:rounded-2xl max-md:bg-background/90 max-md:p-2 max-md:backdrop-blur-xl"
            >
              {pieces.length > 0 && (
                <p aria-live="polite" className="mr-1.5 font-display text-[1.5625rem] leading-tight font-bold tracking-[-0.035em] text-vive max-md:mr-0 max-md:w-[calc(100%-122px)]">
                  {one ? labelOf(one) : `Tomes ${plageDeTomes(numbers)}`}
                </p>
              )}
              {one?.state === 'OWNED' ? (
                <>
                  {onSee && one.number !== null && (
                    <button type="button" onClick={() => onSee(one)} className={PILL}>
                      <Eye size={18} aria-hidden="true" />
                      Voir le tome {one.number}
                    </button>
                  )}
                  {canRemove(one) &&
                    (removing ? (
                      <>
                        <button
                          type="button"
                          autoFocus
                          disabled={busy.has(one.key)}
                          onClick={() => {
                            onRemove(one)
                            restart()
                          }}
                          className="btn-danger min-h-[46px] px-5"
                        >
                          Confirmer le retrait
                        </button>
                        <button type="button" onClick={() => setRemoving(false)} className={PILL}>
                          Garder
                        </button>
                      </>
                    ) : (
                      <button type="button" onClick={() => setRemoving(true)} className={PILL}>
                        <Trash2 size={17} aria-hidden="true" />
                        Retirer
                      </button>
                    ))}
                </>
              ) : (
                <>
                  {(!one || gestureOf(one)) && (
                    <button
                      type="button"
                      disabled={adding || (!!one && busy.has(one.key))}
                      onClick={() => void ownChosen()}
                      className={`${PILL} max-md:order-1 max-md:flex-1`}
                    >
                      <Plus size={17} strokeWidth={3} aria-hidden="true" />
                      {one ? ownLabel(one, whole) : `J’ai les ${plageDeTomes(numbers)}`}
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={adding}
                    aria-pressed={one ? isWanted(one) : undefined}
                    onClick={() => {
                      if (one) return onWant(one)
                      onWantMany?.(numbers)
                      restart()
                    }}
                    className={`${PILL} max-md:order-1`}
                  >
                    <Heart size={17} aria-hidden="true" className={one && isWanted(one) ? 'fill-vive text-vive' : ''} />
                    {one ? 'Je le veux' : 'Je les veux'}
                  </button>
                  {one && onSee && one.number !== null && (
                    <button type="button" aria-label={`Voir le tome ${one.number}`} title={`Voir le tome ${one.number}`} onClick={() => onSee(one)} className={ROUND}>
                      <Eye size={18} aria-hidden="true" />
                    </button>
                  )}
                </>
              )}
              {selectable && (
                <button
                  type="button"
                  aria-pressed={several}
                  aria-label="Choisir plusieurs tomes"
                  title="Choisir plusieurs tomes"
                  onClick={() => (several ? restart() : setSeveral(true))}
                  className={several ? `${ROUND} bg-textPrimary! text-background` : ROUND}
                >
                  <ListChecks size={18} aria-hidden="true" />
                </button>
              )}
            </div>
          ))}

        {editions.length > 1 && (
          <div role="group" aria-label="Éditions" className="flex flex-wrap gap-2">
            {editions.map((name) => (
              <button
                key={name}
                type="button"
                aria-pressed={name === edition}
                onClick={() => {
                  // The copy to remove was chosen in the other edition.
                  setRemoving(false)
                  onEdition?.(name)
                }}
                className={`min-h-11 rounded-full px-4 text-secondaire font-semibold transition active:scale-[0.98] ${name === edition ? 'bg-textPrimary text-background' : 'bg-textPrimary/11 text-textPrimary hover:bg-textPrimary/20'}`}
              >
                {editionLabel(name)}
              </button>
            ))}
          </div>
        )}
        {pieces.length > 0 && (
          <ul
            ref={grid}
            aria-label="Éléments de l’œuvre"
            onPointerLeave={() => setPointed(null)}
            className={`rangee-entree grid items-start ${dense ? 'max-w-[720px] grid-cols-9 gap-1 lg:grid-cols-12 lg:gap-[5px]' : columnsFor(shape, pieces.length)}`}
          >
            {drawn.map((element) => {
              const isChosen = chosen.includes(element)
              const text = element.number !== null ? String(element.number) : labelOf(element)
              const drawing = dense ? (
                <NumberCell element={element} text={text} ring={isChosen && (one ? RING : THIN_RING)} readOnly={readOnly} />
              ) : (
                <CoverTile element={element} text={text} ring={isChosen && (one ? RING : THIN_RING)} shape={shape} workCover={workCover} readOnly={readOnly} />
              )
              const point = {
                onPointerEnter: (event: { pointerType: string }) => event.pointerType === 'mouse' && setPointed(element.key),
              }
              return (
                <li key={element.key} data-element-cle={element.key} className={dense && element.number === null ? 'col-span-3' : 'min-w-0'} {...point}>
                  {readOnly ? (
                    <>
                      <span className="sr-only">{element.label}</span>
                      <div aria-hidden="true">{drawing}</div>
                    </>
                  ) : (
                    <button
                      type="button"
                      aria-label={nameOf(element, labelOf(element))}
                      aria-pressed={isChosen}
                      title={element.label}
                      onClick={(event) => pick(element, event)}
                      onFocus={(event) => event.currentTarget.matches(':focus-visible') && setPointed(element.key)}
                      onBlur={() => setPointed(null)}
                      className="group block w-full select-none"
                    >
                      {drawing}
                    </button>
                  )}
                </li>
              )
            })}
          </ul>
        )}
        {optional.length > FIRST_OPTIONAL && (
          <button type="button" aria-expanded={showAll} onClick={() => setShowAll(!showAll)} className="btn-secondaire w-fit">
            {showAll ? 'Réduire la liste' : `Voir les ${folded.size} autres`}
          </button>
        )}
        {children}
      </div>
    </div>
  )
}

const PILL =
  'inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full bg-textPrimary/11 px-5 font-semibold whitespace-nowrap text-textPrimary transition hover:bg-textPrimary/20 active:scale-[0.98] disabled:opacity-50'
const ROUND =
  'inline-flex size-[46px] shrink-0 items-center justify-center rounded-full bg-textPrimary/11 text-textPrimary transition hover:bg-textPrimary/20 active:scale-[0.98] disabled:opacity-50'

/** "J'ai le 7", "J'ai Armada"; a long name is already written beside the button. */
function ownLabel(element: WorkElementDto, whole: WorkElementDto | null): string {
  if (element.key === whole?.key) return 'Je l’ai'
  if (element.number !== null) return `J’ai le ${element.number}`
  return element.label.length <= 16 ? `J’ai ${element.label}` : 'Je l’ai'
}

function nameOf(element: WorkElementDto, label: string): string {
  if (element.state === 'OWNED') return label
  return `${label}, ${element.state === 'WANTED' ? 'voulu' : element.state === 'UPCOMING' ? 'à paraître' : 'manquant'}`
}

/** The columns follow the number of elements, then the shape: a box needs more room than a volume. */
function columnsFor(shape: string | null, count: number): string {
  if (shape === 'aspect-[16/9]') return 'grid-cols-2 gap-3 lg:grid-cols-4'
  if (shape === 'aspect-square') return 'grid-cols-4 gap-x-2.5 gap-y-3 lg:grid-cols-7'
  if (shape === null) return 'grid-cols-3 gap-3 lg:grid-cols-5'
  if (count <= 8) return 'grid-cols-4 gap-x-3 gap-y-3.5 lg:grid-cols-6'
  if (count <= 24) return 'grid-cols-5 gap-x-2.5 gap-y-3 lg:grid-cols-8'
  return 'grid-cols-7 gap-x-1.5 gap-y-2 lg:grid-cols-12'
}

/** The large cover, in its own proportions; the pointed one fades in over it and moves nothing. */
function LargeCover({ coverRef, src, pointed, workCover, title }: { coverRef: RefObject<HTMLElement | null>; src: string | null; pointed: string | null; workCover: string | null; title: string }) {
  const [ratio, setRatio] = useState(2 / 3)
  const fallback = <div className="h-full w-full" style={{ background: gradientFor(title) }} />
  return (
    <figure
      ref={coverRef}
      data-cible-vol=""
      aria-hidden="true"
      style={{ '--ratio': ratio } as CSSProperties}
      className="relative aspect-(--ratio) w-[min(46vw,calc(240px*var(--ratio)))] overflow-hidden rounded-xl shadow-[0_30px_70px_-20px_rgb(0_0_0/0.8)] md:w-[min(100%,calc(580px*var(--ratio)))]"
    >
      <Jaquette src={src} secours={workCover} loading="eager" onShape={setRatio} repli={fallback} className="h-full w-full object-cover" />
      {pointed && <Jaquette key={pointed} src={pointed} secours={workCover} loading="eager" repli={null} className="absolute inset-0 h-full w-full object-cover" />}
    </figure>
  )
}

const RING = 'shadow-[0_0_0_2px_var(--color-background),0_0_0_5px_var(--color-vive)]'
/** Of several chosen side by side: the wide rings would run into each other. */
const THIN_RING = 'shadow-[0_0_0_2px_var(--color-vive)]'

function CoverTile({ element, text, ring, shape, workCover, readOnly }: { element: WorkElementDto; text: string; /** Its outline when chosen, else false. */ ring: string | false; shape: string | null; workCover: string | null; readOnly: boolean }) {
  const owned = element.state === 'OWNED' || readOnly
  const faded = !owned && !ring
  return (
    <span className="flex flex-col items-center gap-[5px]">
      <span className={`relative block w-full overflow-hidden rounded-[5px] bg-textPrimary/11 ${shape ?? ''} ${ring || ''}`}>
        {/* A volume with no cover shows its number: the cover of the work would read as its own. */}
        <Jaquette
          src={element.coverImageUrl}
          secours={owned && element.number === null ? workCover : null}
          repli={
            <span className={`flex w-full items-center justify-center font-display text-2xl font-bold ${shape ?? 'aspect-[2/3]'} ${owned ? 'bg-[color-mix(in_srgb,var(--color-vive)_34%,var(--color-background))] text-textPrimary' : 'text-textDim'}`} aria-hidden="true">
              {element.number}
            </span>
          }
          className={`${shape ? 'absolute inset-0 h-full w-full object-cover' : 'block h-auto w-full'} ${faded ? 'opacity-[0.42] saturate-[0.6] group-hover:opacity-100 group-hover:saturate-100 group-focus-visible:opacity-100' : ''}`}
        />
        {!readOnly && element.state === 'WANTED' && <Heart size={13} aria-hidden="true" className="absolute top-1.5 right-1.5 fill-white text-white drop-shadow-[0_1px_3px_#000]" />}
      </span>
      <span
        className={`w-full text-center leading-tight [overflow-wrap:anywhere] ${element.number !== null ? 'text-[13px] font-semibold' : 'text-[12.5px] font-medium'} ${
          ring ? 'font-bold text-vive' : owned ? 'text-textPrimary' : 'text-textDim'
        }`}
      >
        {text}
      </span>
    </span>
  )
}

function NumberCell({ element, text, ring, readOnly }: { element: WorkElementDto; text: string; /** Its outline when chosen, else false. */ ring: string | false; readOnly: boolean }) {
  const look = ring
    ? `bg-vive font-bold text-encreVive ${ring}`
    : element.state === 'OWNED' || readOnly
      ? 'bg-[color-mix(in_srgb,var(--color-vive)_34%,var(--color-background))] font-bold text-textPrimary group-hover:bg-textPrimary group-hover:text-background'
      : 'bg-textPrimary/7 font-medium text-textDim group-hover:bg-textPrimary group-hover:text-background'
  return (
    <span className={`relative flex h-9 items-center justify-center rounded-lg px-1 text-sm tabular-nums lg:h-10 lg:text-[15px] ${look}`}>
      <span className="truncate">{text}</span>
      {!readOnly && element.state === 'WANTED' && <Heart size={9} aria-hidden="true" className="absolute top-1 right-1 fill-current" />}
    </span>
  )
}
