import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Camera, Check, Search, Upload } from 'lucide-react'
import { searchEntities } from '@/common/api/entities'
import { listAllOwnerships } from '@/common/api/ownerships'
import { knownVolumes, shelvesToPick } from '@/common/components/pickFromCatalogue/pickable'
import { AjouterAutrement } from '@/common/components/AjouterAutrement'
import { ErrorBanner } from '@/common/components/ErrorBanner'
import { Jaquette } from '@/common/components/Jaquette'
import { SqueletteGrille } from '@/common/components/Squelette'
import { Tuile } from '@/common/components/Tuile'
import { useDebouncedValue } from '@/common/hooks/useDebouncedValue'
import { comparableText } from '@/common/lib/comparableText'
import { coverImageUrlFrom } from '@/common/lib/coverImage'
import { creatorFrom } from '@/common/lib/creatorInfo'
import { queryKeys } from '@/common/lib/queryKeys'
import { collecteParTome } from '@/common/lib/typeDeCollection'
import type { EntityResponse, EntityTypeDto } from '@/common/types/api'
import type { Mine } from './composeHome'
import { Owned } from './Featured'
import { Rangee, type Objet } from '@/common/components/Rangee'
import { workKey } from '@/common/lib/workKey'
import type { ToRegister } from '@/common/hooks/useRegister'
import { useSourceSearch } from '@/common/hooks/useSourceSearch'

const GRID = 'grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-[repeat(auto-fill,minmax(9.375rem,1fr))] lg:gap-x-5 lg:gap-y-6.5'
const SHOWN = 24
/** The covers after this one take their place together. */
const LAST_IN_TURN = 14
/** What fits beside the title. */
const LAST_ADDED = 6
/** One of each category in turn: a big shelf of mangas does not hide the games. */
function inTurn<T>(lists: T[][]): T[] {
  const longest = Math.max(0, ...lists.map((l) => l.length))
  return Array.from({ length: longest }, (_, i) => lists.flatMap((l) => (i < l.length ? [l[i]] : []))).flat()
}

function fromCatalogue(work: EntityResponse, type: EntityTypeDto): ToRegister {
  const known = knownVolumes(work)
  return { title: work.title, type, cover: coverImageUrlFrom(work.attributes), attributes: work.attributes, edition: known?.edition || undefined }
}

/** The corners of a viewfinder. */
const CORNERS = ['top-3 left-3 border-t-3 border-l-3 rounded-tl-xl', 'top-3 right-3 border-t-3 border-r-3 rounded-tr-xl', 'bottom-3 left-3 border-b-3 border-l-3 rounded-bl-xl', 'right-3 bottom-3 border-r-3 border-b-3 rounded-br-xl']

/** The fastest way for a full shelf: a row of spines in a viewfinder. */
function ShelfPhoto({ covers }: { covers: string[] }) {
  return (
    <Link to="/import-photo" className="group relative flex h-full min-h-44 overflow-hidden rounded-lg bg-surface">
      <span aria-hidden="true" className="absolute inset-0 flex items-end gap-1 px-8 pt-8">
        {covers.map((cover, i) => (
          <span key={cover} className="min-w-0 flex-1 overflow-hidden rounded-t-sm bg-surface2" style={{ height: `${[100, 88, 95, 82, 100, 91, 86, 97][i % 8]}%` }}>
            <Jaquette src={cover} className="h-full w-full object-cover" repli={null} />
          </span>
        ))}
      </span>
      <span aria-hidden="true" className="absolute inset-0 bg-linear-to-t from-black/85 via-black/35 to-black/10" />
      {CORNERS.map((corner) => (
        <span key={corner} aria-hidden="true" className={`absolute size-7 border-white transition-transform group-hover:scale-110 motion-reduce:transition-none ${corner}`} />
      ))}
      <span className="relative mt-auto flex w-full items-center justify-center gap-2.5 px-6 pb-7 text-lg font-semibold text-white">
        <Camera size={22} aria-hidden="true" />
        Photographier mon étagère
      </span>
    </Link>
  )
}

const keyOf = (work: ToRegister) => workKey({ entityTypeId: work.type.id, title: work.title })

function asCover(work: ToRegister): Objet {
  return { cle: keyOf(work), titre: work.title, sousTitre: '', couverture: work.cover, entityTypeId: work.type.id, lien: '' }
}

/**
 * The first works of an account (lot 506): what one has at home, found by its
 * title or picked in what the installation knows. A click opens the register bar.
 */
export function Newcomer({ mine, types, step = false, landing, onPick }: { mine: Mine[]; types: EntityTypeDto[]; /** One category of the arrival: its name as title, and the grid stays from one work to the next. */ step?: boolean; /** The key of a cover on its way here: its place stands still. */ landing?: string; onPick: (work: ToRegister) => void }) {
  const [text, setText] = useState('')
  const typed = text.trim()
  const asked = useDebouncedValue(typed, 400)
  const everything = { q: '', entityTypeId: undefined, tagId: undefined }
  const catalogue = useQuery({ queryKey: queryKeys.entities.search(everything), queryFn: () => searchEntities(everything) })
  const ownerships = useQuery({ queryKey: queryKeys.allOwnerships, queryFn: listAllOwnerships })
  const sources = useSourceSearch(types, asked)
  const before = useRef(mine.length)
  // One more work: an empty search for the next one.
  useEffect(() => {
    if (mine.length > before.current) setText('')
    before.current = mine.length
  }, [mine.length])

  // In a step, what one has stays in the grid with its mark: nothing moves under the pointer.
  const known = useMemo(() => {
    const works = inTurn(shelvesToPick(catalogue.data ?? [], step ? [] : (ownerships.data ?? []), types).map(({ type, works }) => works.map((work) => fromCatalogue(work, type))))
    // One recognises a cover: the works without one are found by their title.
    const covered = works.filter((work) => work.cover)
    return (covered.length > 0 ? covered : works).slice(0, SHOWN)
  }, [catalogue.data, ownerships.data, step, types])

  function results(): ToRegister[] {
    const wanted = comparableText(typed)
    const here = (catalogue.data ?? []).flatMap((work) => {
      const type = types.find((t) => t.id === work.entityTypeId)
      return type && comparableText(`${work.title} ${creatorFrom(work.attributes) ?? ''}`).includes(wanted) ? [fromCatalogue(work, type)] : []
    })
    const elsewhere = inTurn(
      (asked === typed ? sources : []).map(({ type, works }) => works.map(({ candidate, title }) => ({ title, type, cover: candidate.imageUrl, attributes: candidate.attributes }))),
    )
    const seen = new Set<string>()
    return [...here, ...elsewhere]
      .filter((work) => {
        const key = keyOf(work)
        return !seen.has(key) && !!seen.add(key)
      })
      .slice(0, SHOWN)
  }

  const searching = typed !== ''
  const owned = new Set(mine.map(workKey))
  const arriving = !searching && (step || mine.length === 0)
  // A photo of a shelf reads volumes.
  const photo = types.some((type) => collecteParTome(type.code))
  const shown = searching ? results() : known
  const waiting = searching ? asked !== typed || sources.some((s) => s.isFetching) : catalogue.isPending || ownerships.isPending
  const silent = searching && sources.some((s) => s.isError)

  return (
    <section aria-label="Ton arrivée" data-champ-de-page="" className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
        <h1 tabIndex={-1} className="arrivee font-display text-[clamp(2.5rem,4.6vw,4.75rem)] leading-none font-bold tracking-[-0.04em] text-balance outline-none">
          {step ? types[0].label : mine.length === 0 ? 'Qu’est-ce que tu as chez toi ?' : 'Et quoi d’autre ?'}
        </h1>
        {mine.length > 0 && (
          <ul aria-label="Déjà ajoutés" className="flex gap-4">
            {mine.slice(0, LAST_ADDED).map((work) => (
              <li key={work.entityId} data-ajoute={workKey(work)}>
                <Owned work={work} />
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative min-w-0 flex-1 basis-56 sm:max-w-[36rem]">
          <Search size={20} aria-hidden="true" className="pointer-events-none absolute top-1/2 left-5 -translate-y-1/2 text-textDim" />
          <input
            type="search"
            aria-label="Chercher ce que tu as"
            placeholder="Un titre, un auteur"
            autoComplete="off"
            value={text}
            onChange={(event) => setText(event.target.value)}
            className="h-15.5 w-full rounded-full bg-surface pr-5 pl-14 text-xl placeholder:text-faint"
          />
        </div>
        <AjouterAutrement compact photo={photo && !arriving} />
        {step && types[0].code === 'BOARD_GAME' && (
          <Link to="/import-bgg" className="btn-plat h-13 flex-1 px-5.5 sm:flex-none">
            <Upload size={18} aria-hidden="true" />
            BoardGameGeek
          </Link>
        )}
      </div>

      {catalogue.isError && <ErrorBanner message={`Le catalogue n’a pas pu être chargé : ${catalogue.error.message}`} />}
      {silent && <p className="text-sm text-textDim">Une source de titres ne répond pas : la liste peut être incomplète.</p>}
      {/* From the first work on, one row: the ideas it brings stay in sight. */}
      {!searching && !arriving && shown.length > 0 && (
        <section aria-label="Titres connus">
          <Rangee objets={shown.map(asCover)} onPick={(key) => onPick(shown.find((work) => keyOf(work) === key)!)} />
        </section>
      )}
      {(arriving || (searching && shown.length > 0)) && (
        <ul aria-label={searching ? 'Titres trouvés' : 'Titres connus'} className={GRID}>
          {arriving && photo && (
            <li className="arrivee col-span-full sm:col-span-3" style={{ '--i': 2 } as CSSProperties}>
              <ShelfPhoto covers={known.slice(0, 8).flatMap((work) => work.cover ?? [])} />
            </li>
          )}
          {shown.map((work, i) => (
            <li key={keyOf(work)} data-oeuvre={keyOf(work)} className={`min-w-0 ${searching || keyOf(work) === landing ? '' : 'arrivee'}`} style={{ '--i': 3 + Math.min(i, LAST_IN_TURN) } as CSSProperties}>
              <div className="relative">
                <button type="button" disabled={owned.has(keyOf(work))} onClick={() => onPick(work)} className="group block w-full text-left disabled:opacity-100">
                  <Tuile objet={{ ...asCover(work), sousTitre: searching ? work.type.label : '' }} />
                </button>
                {owned.has(keyOf(work)) && (
                  <span role="img" aria-label="Chez toi" className="entree-douce pointer-events-none absolute top-2 right-2 flex size-8 items-center justify-center rounded-full bg-vive text-encreVive shadow-lg">
                    <Check size={18} strokeWidth={3} aria-hidden="true" />
                  </span>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      {waiting && shown.length === 0 && <SqueletteGrille tuiles={8} className={GRID} />}
      {searching && !waiting && shown.length === 0 && (
        <p role="status" className="flex flex-wrap items-center gap-2 text-textDim">
          Aucun titre « {typed} »
          <Link to={`/add?q=${encodeURIComponent(typed)}`} className="btn-discret">
            Ajouter à la main
          </Link>
        </p>
      )}
    </section>
  )
}
