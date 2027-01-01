import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, ArrowRight, Check, Loader2, Search, X } from 'lucide-react'
import { quickAdd, searchEntities } from '@/common/api/entities'
import { listEntityTypes } from '@/common/api/entityTypes'
import { listAllOwnerships } from '@/common/api/ownerships'
import { importerDepuisLEtagere } from '@/common/api/shelfImport'
import { ownWorks } from '@/common/api/works'
import { ErrorBanner } from '@/common/components/ErrorBanner'
import { Jaquette } from '@/common/components/Jaquette'
import { SqueletteGrille } from '@/common/components/Squelette'
import { coverImageUrlFrom } from '@/common/lib/coverImage'
import { getEntityTypeVisual } from '@/common/lib/entityTypeVisuals'
import { invaliderApresEnvie, invaliderApresPossession } from '@/common/lib/invalidations'
import { queryKeys } from '@/common/lib/queryKeys'
import { useToast } from '@/common/lib/toast'
import { collecteParTome } from '@/common/lib/typeDeCollection'
import { gradientFor } from '@/common/theme/gradient'
import type { EntityResponse } from '@/common/types/api'
import type { TomeAImporter } from '@/common/types/shelfImport'
import { knownVolumes, shelvesToPick } from './pickable'
import { PickVolumes } from './PickVolumes'

const GRID = 'grid grid-cols-[repeat(auto-fill,minmax(96px,1fr))] items-start gap-3 md:grid-cols-[repeat(auto-fill,minmax(120px,1fr))]'
/** Covers shown per category before "Voir les N": about two rows on a desktop. */
const FIRST = 18
/** What the server takes in one import. */
const MAX_VOLUMES = 500

/** The second step replaces a long list: start at its title, for the eye and for the keyboard. */
function startHere(heading: HTMLElement | null) {
  heading?.focus({ preventScroll: true })
  heading?.scrollIntoView?.({ block: 'start' })
}

const plural = (n: number, word: string) => `${n} ${word}${n > 1 ? 's' : ''}`

/**
 * Tick what one has among the works the installation knows (N-15). Nothing is
 * written before the button of the bar; what is already owned is not offered,
 * and the list says nothing of who owns what. A series asks, in a second step,
 * which volumes.
 */
export function PickFromCatalogue({ title, whenEmpty = null }: { title?: string; whenEmpty?: string | null }) {
  const queryClient = useQueryClient()
  const toast = useToast()
  const params = { q: '', entityTypeId: undefined, tagId: undefined }
  const entities = useQuery({ queryKey: queryKeys.entities.search(params), queryFn: () => searchEntities(params) })
  const ownerships = useQuery({ queryKey: queryKeys.allOwnerships, queryFn: listAllOwnerships })
  const types = useQuery({ queryKey: queryKeys.entityTypes.all, queryFn: listEntityTypes })
  const [filter, setFilter] = useState('')
  const [unfolded, setUnfolded] = useState<ReadonlySet<string>>(new Set())
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set())
  const [volumes, setVolumes] = useState<Readonly<Record<string, ReadonlySet<number>>>>({})
  const [askVolumes, setAskVolumes] = useState(false)

  const shelves = useMemo(
    () => shelvesToPick(entities.data ?? [], ownerships.data ?? [], types.data ?? []),
    [entities.data, ownerships.data, types.data],
  )
  const pickedOf = (byVolume: boolean) =>
    shelves.filter((s) => collecteParTome(s.type.code) === byVolume).flatMap((s) => s.works.filter((w) => picked.has(w.id)))
  const series = pickedOf(true)
  const works = pickedOf(false)
  const volumesOf = (work: EntityResponse) => [...(volumes[work.id] ?? [])].sort((a, b) => a - b)
  const comicType = types.data?.find((type) => type.code === 'COMIC')?.id
  const items: TomeAImporter[] = series.filter((work) => work.entityTypeId !== comicType).flatMap((work) =>
    volumesOf(work).map((volumeNumber) => ({ seriesTitle: work.title, volumeNumber, edition: knownVolumes(work)?.edition || undefined })),
  )
  // The import of a shelf only reads mangas: an album is added like anywhere else.
  const albums = series.filter((work) => work.entityTypeId === comicType).flatMap((work) => volumesOf(work).map((volumeNumber) => ({ work, volumeNumber })))

  function clear() {
    setPicked(new Set())
    setVolumes({})
    setAskVolumes(false)
  }

  const add = useMutation({
    mutationFn: async () => {
      let added = 0
      if (works.length > 0) added += (await ownWorks(works.map((w) => w.id))).added
      for (let i = 0; i < items.length; i += MAX_VOLUMES) added += (await importerDepuisLEtagere(items.slice(i, i + MAX_VOLUMES))).added
      for (const { work, volumeNumber } of albums) {
        await quickAdd({ entityTypeId: work.entityTypeId, title: work.title, condition: 'NEW', volumeNumber })
        added++
      }
      return added
    },
    onSuccess: (added) => {
      const aside = series.filter((w) => !volumes[w.id]?.size).map((w) => w.title)
      toast(
        `${plural(added, 'objet')} dans ta collection` +
          (aside.length > 0 ? ` · sans tome, pas ajouté${aside.length > 1 ? 's' : ''} : ${aside.join(', ')}` : ''),
      )
      clear()
      // On the home page of a new account, the whole screen just changed above the list.
      window.scrollTo({ top: 0 })
    },
    // Also after a failure: the works may be in when the volumes are not.
    onSettled: () => {
      invaliderApresPossession(queryClient)
      invaliderApresEnvie(queryClient)
    },
  })

  const error = entities.error ?? ownerships.error ?? types.error
  if (error) return <ErrorBanner message={`Le catalogue n’a pas pu être chargé : ${error.message}`} />
  if (!entities.data || !ownerships.data || !types.data) return <SqueletteGrille tuiles={9} className={GRID} />
  const total = shelves.reduce((n, s) => n + s.works.length, 0)
  if (total === 0) return whenEmpty && <p className="text-sm text-textDim">{whenEmpty}</p>

  const toggle = (id: string) =>
    setPicked((before) => {
      const next = new Set(before)
      if (!next.delete(id)) next.add(id)
      return next
    })
  const wanted = filter.trim().toLocaleLowerCase('fr')
  const choosing = askVolumes && series.length > 0
  const count = works.length + items.length + albums.length
  const visible = shelves
    .map((s) => ({ ...s, works: s.works.filter((w) => w.title.toLocaleLowerCase('fr').includes(wanted)) }))
    .filter((s) => s.works.length > 0)

  return (
    <section aria-label={title ?? 'Cocher dans le catalogue'} className={`flex flex-col gap-7 ${picked.size > 0 ? 'pb-28' : ''}`}>
      {choosing ? (
        <>
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => setAskVolumes(false)} aria-label="Revenir au catalogue" title="Revenir au catalogue" className="btn-discret min-h-11 min-w-11">
              <ArrowLeft size={18} />
            </button>
            <h2 ref={startHere} tabIndex={-1} className="scroll-mt-28 font-display text-bloc font-bold tracking-[-0.03em] outline-none">
              Quels tomes ?
            </h2>
          </div>
          {series.map((work) => (
            <PickVolumes
              key={work.id}
              work={work}
              known={knownVolumes(work)!}
              picked={volumes[work.id] ?? new Set()}
              onChange={(next) => setVolumes((before) => ({ ...before, [work.id]: next }))}
            />
          ))}
        </>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            {title && <h2 className="font-display text-bloc font-bold tracking-[-0.03em]">{title}</h2>}
            {total > FIRST && (
              <div className="relative w-full sm:w-64">
                <Search size={16} aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-faint" />
                <input
                  type="search"
                  aria-label="Filtrer le catalogue"
                  placeholder="Filtrer"
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                  className="champ w-full pl-10"
                />
              </div>
            )}
          </div>
          {visible.length === 0 && <p className="text-sm text-textDim">Aucune œuvre à ce nom.</p>}
          {visible.map(({ type, works: all }) => {
            const open = wanted !== '' || unfolded.has(type.id)
            return (
              <section key={type.id} aria-label={type.label} className="flex flex-col gap-3">
                <div className="flex items-baseline gap-3">
                  <h3 className="text-section font-semibold">{type.label}</h3>
                  <span className="text-sm text-faint tabular-nums">{all.length}</span>
                  {!open && all.length > FIRST && (
                    <button type="button" onClick={() => setUnfolded((b) => new Set(b).add(type.id))} className="btn-discret ml-auto">
                      Voir les {all.length}
                    </button>
                  )}
                </div>
                <div className={GRID}>
                  {(open ? all : all.slice(0, FIRST)).map((work) => {
                    const on = picked.has(work.id)
                    return (
                      <button
                        key={work.id}
                        type="button"
                        aria-pressed={on}
                        onClick={() => toggle(work.id)}
                        className="flex min-w-0 flex-col gap-1.5 text-left active:scale-[0.98]"
                      >
                        <span
                          className={`relative block w-full overflow-hidden ${getEntityTypeVisual(type).aspectClassName} ${on ? 'ring-3 ring-accent' : 'ring-1 ring-line'}`}
                          style={{ background: gradientFor(work.title) }}
                        >
                          <Jaquette src={coverImageUrlFrom(work.attributes)} className="absolute inset-0 h-full w-full object-cover" repli={null} />
                          {on && (
                            <span className="absolute top-1.5 right-1.5 flex size-7 items-center justify-center rounded-full bg-accent text-accentInk">
                              <Check size={16} strokeWidth={3} aria-hidden="true" />
                            </span>
                          )}
                        </span>
                        <span className="line-clamp-2 text-xs font-semibold">{work.title}</span>
                      </button>
                    )
                  })}
                </div>
              </section>
            )
          })}
        </>
      )}

      {picked.size > 0 && (
        <div
          role="region"
          aria-label="Ta sélection"
          className="barre-verre fixed inset-x-3 bottom-24 z-40 mx-auto flex w-fit max-w-full flex-col gap-2 rounded-[30px] p-2 shadow-token-sm ring-1 ring-ligneVerre lg:bottom-8"
        >
          {add.error && (
            <div role="alert">
              <ErrorBanner message={`Tout n’a pas été ajouté : ${add.error.message}`} />
            </div>
          )}
          <div className="flex items-center gap-3">
            <p aria-live="polite" className="pl-3 text-sm font-bold whitespace-nowrap">
              {choosing ? plural(count, 'objet') : plural(picked.size, 'choisi')}
            </p>
            {series.length > 0 && !choosing ? (
              <button type="button" onClick={() => setAskVolumes(true)} className="btn-primaire">
                Quels tomes ? <ArrowRight size={16} />
              </button>
            ) : (
              <button type="button" onClick={() => add.mutate()} disabled={add.isPending || count === 0} className="btn-primaire">
                {add.isPending ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
                Je les ai
              </button>
            )}
            <button
              type="button"
              onClick={clear}
              disabled={add.isPending}
              aria-label="Tout décocher"
              title="Tout décocher"
              className="flex size-11 items-center justify-center rounded-full text-textDim hover:text-textPrimary"
            >
              <X size={18} />
            </button>
          </div>
        </div>
      )}
    </section>
  )
}
