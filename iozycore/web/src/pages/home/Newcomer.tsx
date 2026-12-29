import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useQueries, useQuery } from '@tanstack/react-query'
import { Camera, ScanBarcode, Search } from 'lucide-react'
import { searchEntities } from '@/common/api/entities'
import { fetchFrenchTitle, searchMetadata } from '@/common/api/metadata'
import { listAllOwnerships } from '@/common/api/ownerships'
import { knownVolumes, shelvesToPick } from '@/common/components/pickFromCatalogue/pickable'
import { ErrorBanner } from '@/common/components/ErrorBanner'
import { Jaquette } from '@/common/components/Jaquette'
import { SqueletteGrille } from '@/common/components/Squelette'
import { useDebouncedValue } from '@/common/hooks/useDebouncedValue'
import { comparableText } from '@/common/lib/comparableText'
import { coverImageUrlFrom } from '@/common/lib/coverImage'
import { indicesDe } from '@/common/lib/indicesOeuvre'
import { queryKeys } from '@/common/lib/queryKeys'
import { isFrenchEnabled, resolvePrimaryTitle, useTitleComposition } from '@/common/lib/titleLanguage'
import { collecteParTome } from '@/common/lib/typeDeCollection'
import { gradientFor } from '@/common/theme/gradient'
import type { EntityResponse, EntityTypeDto } from '@/common/types/api'
import { workKey, type Mine } from './composeHome'
import { Owned } from './Featured'
import type { AspectDe } from './formes'
import type { ToRegister } from './useRegister'

const GRID = 'grid grid-cols-3 items-end gap-x-3 gap-y-5 sm:grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] lg:gap-x-5'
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

/**
 * The first works of an account (lot 506): what one has at home, found by its
 * title or picked in what the installation knows. A click opens the register bar.
 */
export function Newcomer({ mine, types, aspectDe, onPick }: { mine: Mine[]; types: EntityTypeDto[]; aspectDe: AspectDe; onPick: (work: ToRegister) => void }) {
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

  const known = useMemo(
    () =>
      inTurn(
        shelvesToPick(catalogue.data ?? [], ownerships.data ?? [], types).map(({ type, works }) =>
          [...works].sort((a, b) => Number(!!coverImageUrlFrom(b.attributes)) - Number(!!coverImageUrlFrom(a.attributes))).map((work) => fromCatalogue(work, type)),
        ),
      ).slice(0, SHOWN),
    [catalogue.data, ownerships.data, types],
  )

  function results(): ToRegister[] {
    const wanted = comparableText(typed)
    const taken = new Set(mine.map(workKey))
    const here = (catalogue.data ?? []).flatMap((work) => {
      const type = types.find((t) => t.id === work.entityTypeId)
      return type && comparableText(work.title).includes(wanted) ? [fromCatalogue(work, type)] : []
    })
    const elsewhere = inTurn(
      found.map(({ type, works }) =>
        works.map((c) => ({ title: resolvePrimaryTitle(c, composition, frenchTitles.get(c)), type, cover: c.imageUrl, attributes: c.attributes })),
      ),
    )
    const seen = new Set<string>()
    return [...here, ...elsewhere]
      .filter((work) => {
        const key = workKey({ entityTypeId: work.type.id, title: work.title })
        return !taken.has(key) && !seen.has(key) && !!seen.add(key)
      })
      .slice(0, SHOWN)
  }

  const searching = typed !== ''
  const shown = searching ? results() : known
  const waiting = searching ? asked !== typed || sources.some((s) => s.isFetching) : catalogue.isPending || ownerships.isPending
  const silent = searching && sources.some((s) => s.isError)

  return (
    <section aria-label="Ton arrivée" className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
        <h1 tabIndex={-1} className="font-display text-4xl leading-none font-bold tracking-[-0.04em] text-balance outline-none lg:text-6xl">
          {mine.length === 0 ? 'Qu’est-ce que tu as chez toi ?' : 'Et quoi d’autre ?'}
        </h1>
        {mine.length > 0 && (
          <ul aria-label="Déjà ajoutés" className="flex gap-4">
            {mine.map((work) => (
              <li key={work.entityId}>
                <Owned work={work} aspect={aspectDe(work.entityTypeId)} />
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
            placeholder="Un titre"
            autoComplete="off"
            value={text}
            onChange={(event) => setText(event.target.value)}
            className="champ h-14 w-full pl-13 text-lg"
          />
        </div>
        <Link to="/scan" className="btn-secondaire h-14 flex-1 px-6 sm:flex-none">
          <ScanBarcode size={18} aria-hidden="true" />
          Scanner
        </Link>
        <Link to="/import-photo" className="btn-secondaire h-14 flex-1 px-6 sm:flex-none">
          <Camera size={18} aria-hidden="true" />
          Photographier
        </Link>
      </div>

      {catalogue.isError && <ErrorBanner message={`Le catalogue n’a pas pu être chargé : ${catalogue.error.message}`} />}
      {silent && <p className="text-sm text-textDim">Une source de titres ne répond pas : la liste peut être incomplète.</p>}
      {shown.length > 0 && (
        <ul aria-label={searching ? 'Titres trouvés' : 'Titres connus'} className={GRID}>
          {shown.map((work) => (
            <li key={`${work.type.id} ${work.title}`} className="min-w-0">
              <button type="button" onClick={() => onPick(work)} className="block w-full text-left active:scale-[0.98]">
                <span className={`relative block w-full overflow-hidden rounded ${aspectDe(work.type.id)}`} style={{ background: gradientFor(work.title) }}>
                  <Jaquette src={work.cover} className="absolute inset-0 h-full w-full object-cover" repli={null} />
                </span>
                <span className="mt-1.5 line-clamp-2 min-h-[2lh] text-sm leading-tight font-semibold">{work.title}</span>
                {searching && <span className="block text-xs text-textDim">{work.type.label}</span>}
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
