import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Check, ChevronRight, Heart } from 'lucide-react'
import { Couverture } from '@/common/components/Tuile'
import { VolumesUpTo } from '@/common/components/VolumesUpTo'
import { detailsQuery } from '@/common/hooks/useRegister'
import { usePleinCadre } from '@/common/components/pleinCadre/usePleinCadre'
import { coverImageUrlFrom } from '@/common/lib/coverImage'
import { declaredAspectClassName } from '@/common/lib/entityTypeVisuals'
import { collecteParTome } from '@/common/lib/typeDeCollection'
import { isVolumeCount } from '@/common/lib/volumeCount'
import type { WorkElementDto } from '@/common/types/api'
import { factsOf, type Found } from './found'
import { PILL, PILL_VIVID } from '@/common/lib/pill'

export type AnswerFocus = 'title' | 'gesture'

/**
 * One work, large, with what one can say of it: the best answer to what is
 * typed, or the idea of the day. Give it the work as key: the number of
 * volumes belongs to the work.
 */
export function Answer({
  work,
  idea = false,
  forYou = false,
  element,
  focus,
  focusedAt,
  asking = false,
  busy,
  canWrite,
  page,
  onHave,
  onHaveVolume,
  onWant,
}: {
  work: Found
  /** Proposed, not searched: one wants it more often than one has it. */
  idea?: boolean
  /** Chosen from what I have. */
  forYou?: boolean
  /** The volume typed after the title. */
  element?: WorkElementDto
  /** Where the reading starts, when the work was just chosen. */
  focus?: AnswerFocus
  /** When it was asked: asking twice works twice. */
  focusedAt?: number
  /** "Je l'ai" was said on its cover: only the number of volumes is left to say. */
  asking?: boolean
  busy: boolean
  canWrite: boolean
  page: { to: string; state: unknown }
  onHave: (work: Found, volumes: number) => void
  onHaveVolume: (work: Found, element: WorkElementDto) => void
  onWant: (work: Found) => void
}) {
  const series = collecteParTome(work.type.code)
  const [volumes, setVolumes] = useState('1')
  const [counting, setCounting] = useState(asking || !idea)
  const box = useRef<HTMLElement>(null)
  // The search of a source leaves out the cover of a board game.
  const details = useQuery({ ...detailsQuery(work), enabled: !work.cover && !work.entityId && detailsQuery(work).enabled })
  const cover = work.cover ?? coverImageUrlFrom(details.data)
  usePleinCadre(cover)

  useEffect(() => {
    if (!focus) return
    const target = box.current?.querySelector<HTMLElement>(focus === 'title' ? 'h2' : '[data-first]')
    target?.focus({ preventScroll: true })
  }, [focus, focusedAt, counting])

  // The button just used gives way to a statement: the caret goes on to what is left to do.
  const used = useRef(false)
  const state = `${work.mine?.ownedCount} ${element?.state}`
  useEffect(() => {
    if (used.current && document.activeElement === document.body) box.current?.querySelector<HTMLElement>('[data-first]')?.focus({ preventScroll: true })
    used.current = false
  }, [state])

  const owned = work.mine?.ownedCount ?? 0
  const wished = !owned && (work.mine?.wishedCount ?? 0) > 0
  const aspect = declaredAspectClassName(work.type) ?? 'aspect-[2/3]'
  const complete = { ...work, cover }

  const want = (vivid: boolean) => (
    <button type="button" data-first={vivid ? '' : undefined} aria-pressed={wished} disabled={busy} onClick={() => onWant(complete)} className={vivid ? PILL_VIVID : PILL}>
      <Heart size={18} aria-hidden="true" className={wished ? 'fill-current' : ''} />
      Je le veux
    </button>
  )
  const have = (vivid: boolean) => (
    <button
      type="button"
      data-first={vivid ? '' : undefined}
      disabled={busy || (series && counting && !isVolumeCount(volumes))}
      onClick={() => {
        if (series && !counting) return setCounting(true)
        used.current = true
        onHave(complete, Number(volumes))
      }}
      className={vivid ? PILL_VIVID : PILL}
    >
      <Check size={18} strokeWidth={3} aria-hidden="true" />
      Je l’ai
    </button>
  )
  const open = (vivid: boolean) => (
    <Link data-first={vivid ? '' : undefined} to={page.to} state={page.state} className={vivid ? PILL_VIVID : PILL}>
      Voir la fiche
      <ChevronRight size={16} aria-hidden="true" />
    </Link>
  )

  return (
    <section
      ref={box}
      aria-label={work.title}
      className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4.5 gap-y-5 sm:grid-rows-[1fr_auto_auto_1fr] sm:gap-x-11 sm:gap-y-0"
    >
      <Couverture
        objet={{ titre: work.title, couverture: cover }}
        aspect={aspect}
        className={`rounded-[9px] shadow-2xl sm:col-start-1 sm:row-span-4 sm:row-start-1 ${aspect === 'aspect-square' ? 'w-[8.25rem] sm:w-[18rem]' : 'w-[8.25rem] sm:w-[14.75rem]'}`}
      />
      <div className="min-w-0 max-sm:self-center sm:col-start-2 sm:row-start-2">
        <p className="text-textDim max-sm:text-sm">{[forYou ? 'Pour toi' : work.type.label, factsOf(work)].filter(Boolean).join(' · ')}</p>
        <h2
          tabIndex={-1}
          className="mt-2 font-display text-[clamp(1.75rem,8vw,2.5rem)] leading-none font-bold tracking-[-0.045em] text-balance break-words outline-none sm:text-[clamp(2.5rem,5.9vw,4.75rem)]"
        >
          {work.title}
        </h2>
      </div>
      <div className="flex min-w-0 flex-col gap-3.5 max-sm:col-span-2 sm:col-start-2 sm:row-start-3 sm:mt-7.5">
        {!canWrite ? (
          <div>{open(true)}</div>
        ) : element ? (
          <div className="flex flex-wrap items-center gap-3">
            {element.state === 'OWNED' ? (
              <Mine text={`Tu as le ${element.number}`} />
            ) : element.state === 'UPCOMING' ? null : (
              <button type="button" data-first="" disabled={busy} onClick={() => {
                  used.current = true
                  onHaveVolume(work, element)
                }} className={PILL_VIVID}>
                <Check size={18} strokeWidth={3} aria-hidden="true" />
                J’ai le {element.number}
              </button>
            )}
            {open(element.state === 'OWNED' || element.state === 'UPCOMING')}
          </div>
        ) : owned > 0 ? (
          <div className="flex flex-wrap items-center gap-4">
            <Mine text={!series ? 'Chez toi' : work.mine?.totalCount ? `${owned} sur ${work.mine.totalCount} chez toi` : `${owned} ${owned > 1 ? 'tomes' : 'tome'} chez toi`} />
            {open(true)}
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-2.5">
              {idea && !counting ? (
                <>
                  {want(true)}
                  {have(false)}
                </>
              ) : (
                <>
                  {series && <VolumesUpTo value={volumes} onChange={setVolumes} total={work.total} />}
                  {have(true)}
                </>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              {!(idea && !counting) && want(false)}
              {open(false)}
            </div>
          </>
        )}
      </div>
    </section>
  )
}

function Mine({ text }: { text: string }) {
  return (
    <p className="inline-flex items-center gap-2 text-lg font-semibold">
      <Check size={18} strokeWidth={3} aria-hidden="true" className="text-vive" />
      {text}
    </p>
  )
}
