import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { searchEntities } from '@/common/api/entities'
import { listEntityTypes } from '@/common/api/entityTypes'
import { seriesSansTomesConnues } from '@/common/api/metadata'
import { fetchWork, listWorks } from '@/common/api/works'
import { useAuth } from '@/common/hooks/useAuth'
import { NEWCOMER, useIdees } from '@/common/hooks/useIdees'
import { useSourceSearch } from '@/common/hooks/useSourceSearch'
import { readBarcode } from '@/common/lib/barcode'
import { comparableText } from '@/common/lib/comparableText'
import { indicesDe } from '@/common/lib/indicesOeuvre'
import { searchPocketCopy } from '@/common/lib/pocketCopy'
import { queryKeys } from '@/common/lib/queryKeys'
import { collecteParTome } from '@/common/lib/typeDeCollection'
import { readVolume } from '@/common/lib/readVolume'
import { workKey } from '@/common/lib/workKey'
import { bestAnswer, fromEntity, fromSource, isExact, myWorks, onlyOnce, type Found } from './found'

/**
 * Everything the search page shows: the installation first, then the source of
 * each category, each work once, and among them the best answer. A visitor
 * reads the catalogue alone: the sources cost the quotas of the owner.
 */
export function useSearch({ text, typeId, tagId }: { text: string; typeId?: string; tagId?: string }) {
  const { estInvite } = useAuth()
  const code = readBarcode(text)
  const typesQuery = useQuery({ queryKey: queryKeys.entityTypes.all, queryFn: listEntityTypes })
  const types = useMemo(() => typesQuery.data ?? [], [typesQuery.data])
  const params = { q: text, entityTypeId: typeId, tagId }
  const catalogue = useQuery({ queryKey: queryKeys.entities.search(params), queryFn: () => searchEntities(params) })
  const works = useQuery({ queryKey: queryKeys.works.list, queryFn: listWorks, enabled: !estInvite })
  const mine = useMemo(() => myWorks(works.data ?? []), [works.data])

  const asked = typeId ? types.filter((t) => t.id === typeId) : types
  // A tag is a word of the installation: no source knows it. A code is not a title.
  const sources = useSourceSearch(asked, text, !estInvite && !tagId && !code)

  // The series already known to have no volume, from what the server keeps: no source is asked.
  const series = sources.find((s) => collecteParTome(s.type.code))
  const titles = (series?.works ?? []).map((w) => ({ title: w.title, author: indicesDe(w.candidate.attributes).author }))
  const withoutVolumes = useQuery({
    queryKey: queryKeys.metadata.sansTomes(series?.type.id ?? '', titles.map((t) => t.title).join('|')),
    queryFn: () => seriesSansTomesConnues(series!.type.id, titles),
    enabled: titles.length > 0,
  })
  const empty = new Set((withoutVolumes.data ?? []).map((s) => comparableText(s.title)))

  const shelves = asked
    .map((type) => {
      const here = (catalogue.data ?? [])
        .filter((e) => e.entityTypeId === type.id)
        .map((e) => ({ entity: e, work: fromEntity(e, type, mine) }))
        // At rest, a series with nothing catalogued has nothing to show; typed, it is still an answer.
        .filter(({ entity, work }) => text !== '' || estInvite || !!work.mine || entity.variants.length > 0 || !collecteParTome(type.code))
        .map(({ work }) => work)
      const elsewhere = sources.find((s) => s.type.id === type.id)?.works ?? []
      return { type, works: onlyOnce([...here, ...elsewhere.map((w) => fromSource(w, type, mine, here))]) }
    })
    .filter((shelf) => shelf.works.length > 0)
  const all = shelves.flatMap((shelf) => shelf.works)

  // "frieren 14": the work I have whose title is typed, and its volume 14.
  const read = estInvite ? null : readVolume(text)
  const holding = read ? searchPocketCopy((works.data ?? []).filter((w) => w.ownedCount > 0), read.title) : []
  // "naruto 14" is Naruto, even when Boruto moved last.
  const named = holding.find((w) => comparableText(w.title) === comparableText(read!.title)) ?? holding[0]
  const detail = useQuery({
    queryKey: queryKeys.works.detail(named?.entityId ?? ''),
    queryFn: () => fetchWork(named!.entityId),
    enabled: !!named,
  })

  const loading = typesQuery.isPending || catalogue.isPending || (!estInvite && works.isPending)
  const waiting = loading || sources.some((s) => s.isFetching) || (!!named && detail.isPending)

  // The best answer does not change under the finger once shown: at once when the installation has this very title,
  // otherwise when all the sources have answered.
  const search = `${text} ${typeId} ${tagId}`
  const [held, setHeld] = useState<{ search: string; key: string }>()
  const kept = held?.search === search ? all.find((w) => w.key === held.key) : undefined
  const first = text === '' || code || loading ? undefined : bestAnswer(all, text, works.data ?? [])
  const best = kept ?? (first && (!waiting || (isExact(first, text) && first.entityId)) ? first : undefined)
  if (best && !kept) setHeld({ search, key: best.key })

  const volume = named && read && detail.data?.entityId === named.entityId ? detail.data.elements.find((e) => e.number === read.number && !e.optional) : undefined
  const namedType = types.find((t) => t.id === named?.entityTypeId)

  const owned = works.data?.filter((w) => w.ownedCount > 0).length
  const ideas = useIdees(owned === undefined ? undefined : Math.min(owned, NEWCOMER))
  const suggested = ideas.idees.flatMap((idea): Found[] => {
    const type = types.find((t) => t.id === idea.entityTypeId)
    const key = workKey(idea)
    // Without a cover, there is nothing to look at; an idea now owned or wished has had its answer.
    if (!type || !idea.imageUrl || mine(undefined, key)) return []
    return [
      {
        key,
        title: idea.title,
        longTitle: idea.title,
        type,
        cover: idea.imageUrl,
        attributes: idea.attributes,
        total: collecteParTome(type.code) ? indicesDe(idea.attributes).totalVolumes : undefined,
      },
    ]
  })

  return {
    code,
    types,
    shelves,
    all,
    best,
    loading,
    waiting,
    /** The volume typed after a title, and the work it belongs to. */
    volume:
      named && namedType && volume
        ? {
            element: volume,
            work: {
              key: workKey(named),
              title: named.title,
              longTitle: named.title,
              type: namedType,
              cover: volume.coverImageUrl ?? named.coverImageUrl,
              attributes: {},
              total: named.totalCount ?? undefined,
              entityId: named.entityId,
              mine: named,
            } satisfies Found,
          }
        : undefined,
    ideas: suggested,
    searchingIdeas: ideas.enCours,
    hasNoVolume: (work: Found) => !!work.candidate && empty.has(comparableText(work.title)),
    /** Not read is not empty: without my works, nothing says what is mine, and nothing is written. */
    failed: [typesQuery, catalogue, works, detail].filter((q) => q.isLoadingError),
    silent: sources.filter((s) => s.isError),
    canWrite: !estInvite && !!works.data,
    readAt: works.dataUpdatedAt,
  }
}
