import { ChevronLeft } from 'lucide-react'
import { ALL, listOf, OTHERS, sorted, sortIn, sortsOf, type ProfilePart } from '@/common/lib/profileParts'
import type { SharedSpaceDto } from '@/common/types/share'
import { CategoryIndex } from './CategoryIndex'
import { CoverGrid } from './CoverGrid'
import { RankedRows } from './RankedRows'

/** The works of the open part, in the order chosen: the rankings are orders too (owner, 2026-12-29). */
export function ProfileWorks({
  data,
  part,
  inOthers,
  asked,
  linked,
  onOpen,
  onSort,
}: {
  data: SharedSpaceDto
  part: ProfilePart
  /** A small category, opened from the index of the others. */
  inOthers: boolean
  asked: string
  linked: boolean
  onOpen: (key: string) => void
  onSort: (key: string) => void
}) {
  if (part.inside) {
    return (
      <section aria-label={part.label}>
        <CategoryIndex categories={part.inside} onOpen={onOpen} />
      </section>
    )
  }
  const sorts = sortsOf(data, part.works, part.key)
  const sort = sortIn(sorts, asked)
  const list = listOf(data, sort)
  const categories = Object.fromEntries(data.collection.flatMap((u) => u.items.map((work) => [work.entityId, u.label])))
  return (
    <section aria-label={part.label} className="flex min-w-0 flex-col gap-7">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        {inOthers && (
          <h2 className="font-display text-section font-bold tracking-[-0.02em] text-textPrimary">
            <button type="button" aria-expanded onClick={() => onOpen(OTHERS)} className="flex min-h-11 items-center gap-1.5">
              <ChevronLeft size={20} aria-hidden="true" />
              {part.label}
            </button>
          </h2>
        )}
        {part.works.length > 1 && sorts.length > 1 && (
          <div role="group" aria-label="Trier" className="defilement-discret -mr-4 flex min-w-0 gap-1.75 overflow-x-auto pr-4 sm:mr-0 sm:flex-wrap sm:pr-0">
            {sorts.map((one) => (
              <button
                key={one.key}
                type="button"
                aria-pressed={one.key === sort}
                onClick={() => onSort(one.key)}
                className={`inline-flex min-h-11 shrink-0 items-center rounded-full px-4.5 text-[0.9375rem] font-semibold whitespace-nowrap transition-colors ${
                  one.key === sort ? 'bg-textPrimary text-background' : 'bg-softBtn text-textPrimary hover:brightness-125'
                }`}
              >
                {one.label}
              </button>
            ))}
          </div>
        )}
      </div>
      {list ? (
        <RankedRows list={list} only={part.key === ALL ? null : new Set(part.works.map((work) => work.entityId))} linked={linked} />
      ) : (
        <CoverGrid key={part.key} label={part.label} works={sorted(data, part.works, sort)} ratings={data.ratings} categories={categories} linked={linked} />
      )}
    </section>
  )
}
