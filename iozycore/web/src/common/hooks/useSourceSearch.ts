import { useQueries } from '@tanstack/react-query'
import { fetchFrenchTitle, searchMetadata } from '@/common/api/metadata'
import { indicesDe } from '@/common/lib/indicesOeuvre'
import { queryKeys } from '@/common/lib/queryKeys'
import { candidateDisplayTitle, isFrenchEnabled, resolvePrimaryTitle, useTitleComposition } from '@/common/lib/titleLanguage'
import { collecteParTome } from '@/common/lib/typeDeCollection'
import type { EntityTypeDto, MetadataCandidateDto } from '@/common/types/api'

/** The source of the mangas does not know their French titles: each one is a search of its own. */
const FRENCH_TITLES = 6
/** Asking a source for two letters brings nothing back. */
const MIN_LETTERS = 3

/** A work a source knows. */
export interface SourceWork {
  candidate: MetadataCandidateDto
  /** The one to register: the server recognises a work by it. */
  title: string
  /** The one to read, with the titles in the other languages: "L'Attaque des Titans (Shingeki no Kyojin)". */
  longTitle: string
}

/** Asks the source of each category for a title, all at once: one that is slow or down does not hide the others. */
export function useSourceSearch(types: EntityTypeDto[], text: string, enabled = true) {
  const composition = useTitleComposition()
  const asking = enabled && text.length >= MIN_LETTERS
  const sourced = types.filter((t) => t.hasMetadataProvider)
  const answers = useQueries({
    queries: sourced.map((type) => ({
      queryKey: queryKeys.metadata.search(type.id, text),
      queryFn: ({ signal }: { signal?: AbortSignal }) => searchMetadata(type.id, text, signal),
      enabled: asking,
    })),
  })
  const found = sourced.map((type, i) => ({ type, answer: answers[i], works: asking ? (answers[i].data ?? []).filter((c) => !c.volume) : [] }))
  const foreign = isFrenchEnabled(composition)
    ? found
        .filter(({ type }) => collecteParTome(type.code))
        .flatMap(({ type, works }) => works.slice(0, FRENCH_TITLES).filter((work) => !work.attributes.titleFrench).map((work) => ({ type, work })))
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
  // A work is registered by its title: until the French ones are read, showing it would register another work.
  const untitled = new Set(foreign.filter((_, i) => french[i]?.isPending).map(({ type }) => type.id))
  const titles = new Map(foreign.map(({ work }, i) => [work, french[i]?.data ?? undefined]))

  return found.map(({ type, answer, works }) => ({
    type,
    isFetching: asking && (answer.isFetching || untitled.has(type.id)),
    isError: asking && answer.isError && !answer.isFetching,
    retry: () => void answer.refetch(),
    works: (untitled.has(type.id) ? [] : works).map(
      (candidate): SourceWork => ({
        candidate,
        title: resolvePrimaryTitle(candidate, composition, titles.get(candidate)),
        longTitle: candidateDisplayTitle(candidate, composition, titles.get(candidate)),
      }),
    ),
  }))
}
