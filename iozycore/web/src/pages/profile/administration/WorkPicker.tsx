import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { searchEntities } from '@/common/api/entities'
import { ErrorBanner } from '@/common/components/ErrorBanner'
import { Jaquette } from '@/common/components/Jaquette'
import { useDebouncedValue } from '@/common/hooks/useDebouncedValue'
import { coverImageUrlFrom } from '@/common/lib/coverImage'
import { queryKeys } from '@/common/lib/queryKeys'
import { gradientFor } from '@/common/theme/gradient'
import type { EntityResponse } from '@/common/types/api'

const SUGGESTIONS = 6

/** One work of the catalogue, found by its title and recognized by its cover. */
export function WorkPicker({
  label,
  entityTypeId,
  without,
  disabled = false,
  onPick,
}: {
  label: string
  /** Only this category. */
  entityTypeId?: string
  /** A work already chosen. */
  without?: string
  disabled?: boolean
  onPick: (work: EntityResponse) => void
}) {
  const [query, setQuery] = useState('')
  const wanted = useDebouncedValue(query.trim(), 250)
  const params = { q: wanted, entityTypeId }
  const works = useQuery({
    queryKey: queryKeys.entities.search(params),
    queryFn: () => searchEntities(params),
    enabled: wanted !== '',
  })
  const found = query.trim() === '' ? [] : (works.data ?? []).filter((work) => work.id !== without).slice(0, SUGGESTIONS)

  return (
    <>
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        aria-label={label}
        placeholder={label}
        className="champ"
      />
      {works.isError && <ErrorBanner message={works.error.message} />}
      {found.length > 0 && (
        <ul className="grid grid-cols-3 gap-3 sm:grid-cols-6">
          {found.map((work) => (
            <li key={work.id}>
              <button
                type="button"
                disabled={disabled}
                onClick={() => onPick(work)}
                className="flex w-full flex-col gap-2 rounded-xl text-left text-sm font-medium text-textPrimary hover:text-accentText"
              >
                <WorkCover work={work} className="w-full" />
                <span className="line-clamp-2">{work.title}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

export function WorkCover({
  work,
  className,
}: {
  work: { title: string; attributes: Record<string, unknown> }
  className: string
}) {
  return (
    <span className={`block aspect-[2/3] overflow-hidden rounded-lg ${className}`} style={{ background: gradientFor(work.title) }}>
      <Jaquette src={coverImageUrlFrom(work.attributes)} className="h-full w-full object-cover" repli={null} />
    </span>
  )
}
