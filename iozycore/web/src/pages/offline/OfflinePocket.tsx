import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { RotateCw, Search, WifiOff } from 'lucide-react'
import { Jaquette } from '@/common/components/Jaquette'
import { cleLigne } from '@/common/hooks/useJeLAi'
import { CoversThroughServer } from '@/common/lib/coverAddress'
import { getEntityTypeVisual } from '@/common/lib/entityTypeVisuals'
import { coverOfLine, grouperLignes } from '@/common/lib/groupesAAcheter'
import { readKeptCover } from '@/common/lib/keptCovers'
import { searchPocketCopy, pocketLine, type PocketCopy } from '@/common/lib/pocketCopy'
import { isoLocal } from '@/common/lib/releaseDate'
import type { EntityTypeDto, PocketWorkDto, ToBuyElementDto, ToBuyLineDto } from '@/common/types/api'

const DATE = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

/** How many numbers a cover shows before "+N". */
const NUMBERS_SHOWN = 3

/**
 * The collection without network: the server does not answer (no signal in a
 * shop, the NAS asleep). Two questions: "what am I looking for?", a wall of
 * covers by category, and "do I already have it?", the search.
 *
 * It reads the pocket copy kept on the device, and says it is a copy, with its
 * date. Nothing is written from here.
 */
export function OfflinePocket({
  copy,
  message,
  onRetry,
  retrying,
}: {
  copy: PocketCopy
  message: string
  onRetry: () => void
  retrying: boolean
}) {
  const [today] = useState(() => isoLocal(new Date()))
  const sections = useMemo(() => shopSections(copy, today), [copy, today])
  /** The category shown; null for the search. */
  const [typeId, setTypeId] = useState<string | null>(sections[0]?.typeId ?? null)
  const [query, setQuery] = useState('')
  /** The work of the cover that was pressed, until something else is typed. */
  const [pressed, setPressed] = useState<string | null>(null)
  const found = useMemo(
    () => (pressed ? copy.works.filter((w) => w.entityId === pressed) : searchPocketCopy(copy.works, query, copy.toBuy)),
    [copy, query, pressed],
  )
  const section = sections.find((s) => s.typeId === typeId)
  const title = section ? (section.type?.label ?? 'Autres') : 'Ta collection'
  const count = section ? section.lines.reduce((n, line) => n + Math.max(1, line.elements.length), 0) : copy.works.length

  return (
    // The server is out of reach: a cover that is not kept is tried at its own host.
    <CoversThroughServer value={false}>
      <main className="mx-auto flex min-h-screen w-full max-w-[1280px] flex-col gap-4 px-3.5 pb-32 sm:px-6">
        <header className="sticky top-0 z-20 -mx-3.5 bg-background px-5 pt-[max(20px,env(safe-area-inset-top))] pb-3 sm:-mx-6 sm:px-6">
          <div className="flex items-center justify-between gap-3">
            <h1 className="min-w-0 font-display text-[34px] leading-none font-bold tracking-[-0.04em] text-textPrimary">
              {title} <span className="text-accent tabular-nums">{count}</span>
            </h1>
            <button
              type="button"
              onClick={onRetry}
              disabled={retrying}
              aria-label={retrying ? 'Nouvelle tentative…' : 'Réessayer'}
              className="-my-2 -mr-2 flex size-11 shrink-0 items-center justify-center rounded-full text-textDim hover:text-textPrimary"
            >
              <RotateCw size={18} aria-hidden="true" className={retrying ? 'animate-spin' : ''} />
            </button>
          </div>
          <div className="mt-2 flex gap-x-2 text-mention text-textDim">
            <WifiOff size={14} aria-hidden="true" className="mt-0.5 shrink-0" />
            <p className="shrink-0 font-semibold text-textPrimary">
              <span className="sr-only">Copie du </span>
              {DATE.format(new Date(copy.savedAt))}
            </p>
            <p role="status" className="min-w-0">
              {message}
            </p>
          </div>
        </header>

        {section ? (
          <Wall
            type={section.type}
            lines={section.lines}
            onOpen={(line) => {
              setPressed(line.entityId)
              setQuery(line.title)
              setTypeId(null)
            }}
          />
        ) : (
          <>
            <label className="relative block">
              <span className="sr-only">Chercher dans la copie</span>
              <Search size={18} aria-hidden="true" className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-textDim" />
              <input
                type="search"
                value={query}
                onChange={(e) => {
                  setPressed(null)
                  setQuery(e.target.value)
                }}
                placeholder="Un titre…"
                autoFocus
                className="champ w-full pl-11"
              />
            </label>

            {query.trim() !== '' && found.length === 0 && (
              <p className="text-corps text-textPrimary">Pas dans ta collection ni tes envies, d’après cette copie.</p>
            )}

            {found.length > 0 && (
              <ul aria-label="Dans la copie" className="flex flex-col">
                {found.slice(0, 40).map((w) => (
                  <li key={w.entityId} className="border-t border-line py-3">
                    <p className="font-display text-lg font-bold text-textPrimary">{w.title}</p>
                    <p className="text-corps text-textDim">{pocketLine(w)}</p>
                    <ToFind work={w} lines={sections.flatMap((s) => s.lines).filter((line) => line.entityId === w.entityId)} />
                  </li>
                ))}
              </ul>
            )}
          </>
        )}

        {sections.length > 0 && (
          <nav
            aria-label="Catégories"
            className="fixed inset-x-4 bottom-[max(16px,env(safe-area-inset-bottom))] z-20 mx-auto flex max-w-[480px] items-center gap-1 rounded-full bg-surface p-1.5 shadow-lg ring-1 ring-line"
          >
            <div className="flex min-w-0 flex-1 gap-1 overflow-x-auto rounded-full [scrollbar-width:none]">
              {sections.map((s) => {
                const Icon = getEntityTypeVisual(s.type).icon
                return (
                  <Tab key={s.typeId} label={s.type?.label ?? 'Autres'} active={s === section} onClick={() => setTypeId(s.typeId)}>
                    <Icon size={20} aria-hidden="true" />
                  </Tab>
                )
              })}
            </div>
            <Tab
              label="Chercher"
              active={!section}
              onClick={() => {
                setPressed(null)
                setQuery('')
                setTypeId(null)
              }}
            >
              <Search size={20} aria-hidden="true" />
            </Tab>
          </nav>
        )}
      </main>
    </CoversThroughServer>
  )
}

interface ShopSection {
  typeId: string
  type: EntityTypeDto | undefined
  lines: ToBuyLineDto[]
}

/** What is on sale and not here yet, by category, the longest first: the list and the order of "Mes manques". */
function shopSections(copy: PocketCopy, today: string): ShopSection[] {
  const { sortis, suite, envies } = grouperLignes(copy.toBuy, today)
  const sections = new Map<string, ShopSection>()
  for (const line of [...sortis, ...suite, ...envies]) {
    const typeId = line.entityTypeId
    const section = sections.get(typeId) ?? { typeId, type: copy.types.find((t) => t.id === typeId), lines: [] }
    section.lines.push(line)
    sections.set(typeId, section)
  }
  return [...sections.values()].sort((a, b) => b.lines.length - a.lines.length)
}

/** What the line above does not tell: an expansion, an edition, a wished volume of a paused series. */
function ToFind({ work, lines }: { work: PocketWorkDto; lines: ToBuyLineDto[] }) {
  const names = lines
    .flatMap((line) => line.elements)
    .filter((e) => e.key !== 'work' && (e.number === null || !work.missingNumbers.includes(e.number)))
    .map(nameOf)
  return names.length > 0 ? <p className="text-corps text-textDim">À trouver : {names.join(', ')}</p> : null
}

function nameOf(element: ToBuyElementDto): string {
  return element.number === null ? element.label : String(element.number)
}

function Tab({ label, active, onClick, children }: { label: string; active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={active}
      onClick={onClick}
      className={`flex size-12 shrink-0 items-center justify-center rounded-full transition ${
        active ? 'bg-accent text-accentInk' : 'text-textDim hover:text-textPrimary'
      }`}
    >
      {children}
    </button>
  )
}

function Wall({ type, lines, onOpen }: { type: EntityTypeDto | undefined; lines: ToBuyLineDto[]; onOpen: (line: ToBuyLineDto) => void }) {
  const shape = getEntityTypeVisual(type).aspectClassName
  // A book cover stays readable on a third of a phone; a wider box needs half of it.
  const columns = shape === 'aspect-[2/3]' ? 'grid-cols-3' : 'grid-cols-2'
  return (
    <ul className={`grid gap-2.5 ${columns} sm:grid-cols-[repeat(auto-fill,minmax(160px,1fr))]`}>
      {lines.map((line) => (
        <li key={cleLigne(line)}>
          <CoverToFind line={line} shape={shape} onOpen={() => onOpen(line)} />
        </li>
      ))}
    </ul>
  )
}

/** One cover to look for: the next number in large, or the name of the edition or expansion. */
function CoverToFind({ line, shape, onOpen }: { line: ToBuyLineDto; shape: string; onOpen: () => void }) {
  const cover = useKeptCover(coverOfLine(line))
  // "work" is the whole work: the cover already says it.
  const names = line.elements.filter((e) => e.key !== 'work').map(nameOf)
  const numbered = line.elements[0]?.number != null
  const shown = numbered ? NUMBERS_SHOWN : 1
  const others = names.slice(1, shown)
  const hidden = names.length - shown
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={names.length > 0 ? `${line.title} : ${names.join(', ')}` : line.title}
      className={`relative block w-full overflow-hidden rounded-[10px] bg-surface2 text-left ${shape}`}
    >
      <Jaquette
        src={cover}
        className="absolute inset-0 size-full object-cover"
        repli={<span className="absolute inset-x-2.5 top-2.5 line-clamp-4 font-display text-corps leading-tight font-bold text-textPrimary">{line.title}</span>}
      />
      {names.length > 0 && (
        <span className="absolute inset-x-0 bottom-0 flex flex-wrap items-baseline gap-x-2 bg-gradient-to-b from-transparent to-black/85 to-60% px-2.5 pt-9 pb-2 font-display font-bold tracking-[-0.04em] text-white tabular-nums">
          <span className={numbered ? 'text-[44px] leading-[0.85]' : 'line-clamp-2 text-lg leading-tight'}>{names[0]}</span>
          {others.length + Math.max(0, hidden) > 0 && (
            <span className="flex gap-x-1.5 text-lg leading-tight">
              {others.map((name) => (
                <span key={name}>{name}</span>
              ))}
              {hidden > 0 && <span>+{hidden}</span>}
            </span>
          )}
        </span>
      )}
    </button>
  )
}

/** The cover kept on the device, else its own address; null while looking. */
function useKeptCover(url: string | null): string | null {
  const [source, setSource] = useState<string | null>(null)
  useEffect(() => {
    if (!url) return
    let left = false
    let made: string | null = null
    void readKeptCover(url).then((image) => {
      if (left) return
      made = image && URL.createObjectURL(image)
      setSource(made ?? url)
    })
    return () => {
      left = true
      if (made) URL.revokeObjectURL(made)
    }
  }, [url])
  return url ? source : null
}
