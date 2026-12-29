import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useQueries, useQuery } from '@tanstack/react-query'
import { Search } from 'lucide-react'
import { searchEntities } from '@/common/api/entities'
import { fetchFrenchTitle, searchMetadata } from '@/common/api/metadata'
import { listAllOwnerships } from '@/common/api/ownerships'
import { knownVolumes, shelvesToPick } from '@/common/components/pickFromCatalogue/pickable'
import { AjouterAutrement } from '@/common/components/AjouterAutrement'
import { ErrorBanner } from '@/common/components/ErrorBanner'
import { SqueletteGrille } from '@/common/components/Squelette'
import { Tuile } from '@/common/components/Tuile'
import { useDebouncedValue } from '@/common/hooks/useDebouncedValue'
import { comparableText } from '@/common/lib/comparableText'
import { coverImageUrlFrom } from '@/common/lib/coverImage'
import { creatorFrom } from '@/common/lib/creatorInfo'
import { indicesDe } from '@/common/lib/indicesOeuvre'
import { queryKeys } from '@/common/lib/queryKeys'
import { isFrenchEnabled, resolvePrimaryTitle, useTitleComposition } from '@/common/lib/titleLanguage'
import { collecteParTome } from '@/common/lib/typeDeCollection'
import type { EntityResponse, EntityTypeDto } from '@/common/types/api'
import { workKey, type Mine, type Objet } from './composeHome'
import { Owned } from './Featured'
import { Rangee } from './Couvertures'
import type { ToRegister } from './useRegister'

const GRID = 'grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-[repeat(auto-fill,minmax(9.375rem,1fr))] lg:gap-x-5 lg:gap-y-6.5'
const SHOWN = 24
/** The source of the mangas does not know their French titles: each one is a search of its own. */
const FRENCH_TITLES = 6
/** Asking a source for two letters brings nothing back. */
const MIN_LETTERS = 3

/** One of each category in turn: a big shelf of mangas does not hide the games. */
function inTurn<T>(lists: T[][]): T[] {
  const longest = Math.max(0, ...lists.map((l) => l.length))
  return Array.from({ length: longest }, (_, i) => lists.flatMap((l) => (i < l.length ? [l[i]] : []))).flat()
}

function fromCatalogue(work: EntityResponse, type: EntityTypeDto): ToRegister {
  const known = knownVolumes(work)
  return { title: work.title, type, cover: coverImageUrlFrom(work.attributes), attributes: work.attributes, edition: known?.edition || undefined }
}

const keyOf = (work: ToRegister) => workKey({ entityTypeId: work.type.id, title: work.title })

function asCover(work: ToRegister): Objet {
  return { cle: keyOf(work), titre: work.title, sousTitre: '', couverture: work.cover, entityTypeId: work.type.id, lien: '' }
}

/**
 * The first works of an account (lot 506): what one has at home, found by its
 * title or picked in what the installation knows. A click opens the register bar.
 */
export function Newcomer({ mine, types, onPick }: { mine: Mine[]; types: EntityTypeDto[]; onPick: (work: ToRegister) => void }) {
  const [text, setText] = useState('')
  const typed = text.trim()
  const asked = useDebouncedValue(typed, 400)
  const composition = useTitleComposition()
  const everything = { q: '', entityTypeId: undefined, tagId: undefined }
  const catalogue = useQuery({ queryKey: queryKeys.entities.search(everything), queryFn: () => searchEntities(everything) })
  const ownerships = useQuery({ queryKey: queryKeys.allOwnerships, queryFn: listAllOwnerships })
  const sourced = types.filter((t) => t.hasMetadataProvider)
  const sources = useQueries({
    queries: sourced.map((type) => ({
      queryKey: queryKeys.metadata.search(type.id, asked),
      queryFn: ({ signal }: { signal?: AbortSignal }) => searchMetadata(type.id, asked, signal),
      enabled: asked.length >= MIN_LETTERS,
    })),
  })

  const found =
    asked === typed ? sources.map((source, i) => ({ type: sourced[i], works: (source.data ?? []).filter((c) => !c.volume) })) : []
  const foreign = isFrenchEnabled(composition)
    ? found
        .filter(({ type }) => collecteParTome(type.code))
        .flatMap(({ type, works }) => works.slice(0, FRENCH_TITLES).map((work) => ({ type, work })))
    : []
  const french = useQueries({
    queries: foreign.map(({ type, work }) => ({
      queryKey: queryKeys.metadata.frenchTitle(type.id, work.title),
      queryFn: ({ signal }: { signal?: AbortSignal }) => {
        const { author, malId, titleRomaji } = indicesDe(work.attributes)
        return fetchFrenchTitle(type.id, work.title, { author, malId, titleRomaji, signal })
      },
      staleTime: Infinity,
      retry: false,
    })),
  })
  const frenchTitles = new Map(foreign.map(({ work }, i) => [work, french[i]?.data ?? undefined]))

  const before = useRef(mine.length)
  // One more work: an empty search for the next one.
  useEffect(() => {
    if (mine.length > before.current) setText('')
    before.current = mine.length
  }, [mine.length])

  const known = useMemo(() => {
    const works = inTurn(shelvesToPick(catalogue.data ?? [], ownerships.data ?? [], types).map(({ type, works }) => works.map((work) => fromCatalogue(work, type))))
    // One recognises a cover: the works without one are found by their title.
    const covered = works.filter((work) => work.cover)
    return (covered.length > 0 ? covered : works).slice(0, SHOWN)
  }, [catalogue.data, ownerships.data, types])

  function results(): ToRegister[] {
    const wanted = comparableText(typed)
    const taken = new Set(mine.map(workKey))
    const here = (catalogue.data ?? []).flatMap((work) => {
      const type = types.find((t) => t.id === work.entityTypeId)
      return type && comparableText(`${work.title} ${creatorFrom(work.attributes) ?? ''}`).includes(wanted) ? [fromCatalogue(work, type)] : []
    })
    const elsewhere = inTurn(
      found.map(({ type, works }) =>
        works.map((c) => ({ title: resolvePrimaryTitle(c, composition, frenchTitles.get(c)), type, cover: c.imageUrl, attributes: c.attributes })),
      ),
    )
    const seen = new Set<string>()
    return [...here, ...elsewhere]
      .filter((work) => {
        const key = keyOf(work)
        return !taken.has(key) && !seen.has(key) && !!seen.add(key)
      })
      .slice(0, SHOWN)
  }

  const searching = typed !== ''
  const shown = searching ? results() : known
  const waiting = searching ? asked !== typed || sources.some((s) => s.isFetching) : catalogue.isPending || ownerships.isPending
  const silent = searching && sources.some((s) => s.isError)

  return (
    <section aria-label="Ton arrivée" data-champ-de-page="" className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
        <h1 tabIndex={-1} className="font-display text-[clamp(2.5rem,4.6vw,4.75rem)] leading-none font-bold tracking-[-0.04em] text-balance outline-none">
          {mine.length === 0 ? 'Qu’est-ce que tu as chez toi ?' : 'Et quoi d’autre ?'}
        </h1>
        {mine.length > 0 && (
          <ul aria-label="Déjà ajoutés" className="flex gap-4">
            {mine.map((work) => (
              <li key={work.entityId}>
                <Owned work={work} />
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="flex flex-wrap gap-2.5">
        <div className="relative w-full sm:w-[36rem] sm:max-w-full">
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
        <AjouterAutrement />
      </div>

      {catalogue.isError && <ErrorBanner message={`Le catalogue n’a pas pu être chargé : ${catalogue.error.message}`} />}
      {silent && <p className="text-sm text-textDim">Une source de titres ne répond pas : la liste peut être incomplète.</p>}
      {/* From the first work on, one row: the ideas it brings stay in sight. */}
      {!searching && mine.length > 0 && shown.length > 0 && (
        <section aria-label="Titres connus">
          <Rangee objets={shown.map(asCover)} onPick={(key) => onPick(shown.find((work) => keyOf(work) === key)!)} />
        </section>
      )}
      {(searching || mine.length === 0) && shown.length > 0 && (
        <ul aria-label={searching ? 'Titres trouvés' : 'Titres connus'} className={GRID}>
          {shown.map((work) => (
            <li key={keyOf(work)} className="min-w-0">
              <button type="button" onClick={() => onPick(work)} className="group block w-full text-left">
                <Tuile objet={{ ...asCover(work), sousTitre: searching ? work.type.label : '' }} />
              </button>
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
