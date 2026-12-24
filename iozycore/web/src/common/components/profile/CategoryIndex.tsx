import { Jaquette } from '@/common/components/Jaquette'
import { TexteCoupe } from '@/common/components/TexteCoupe'
import type { ProfilePart } from '@/common/lib/profileParts'
import { gradientFor } from '@/common/theme/gradient'

/** The smaller categories, as a plain index: a cover, a name, a figure. A line opens its category. */
export function CategoryIndex({ categories, onOpen }: { categories: ProfilePart[]; onOpen: (key: string) => void }) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-1 sm:grid-cols-[repeat(auto-fill,minmax(14rem,1fr))] sm:gap-x-8">
      {categories.map((category) => {
        const [first] = category.works
        return (
          <li key={category.key} className="min-w-0">
            <button
              type="button"
              onClick={() => onOpen(category.key)}
              className="flex w-full items-center gap-3 rounded-xl py-1.5 text-left transition-[filter] hover:brightness-110"
            >
              <span data-vol={`${category.key}-${first.entityId}`} className="block h-14 w-11 shrink-0">
                <Jaquette
                  src={first.coverImageUrl}
                  className="h-full w-full rounded bg-surface2 object-cover"
                  repli={<span className="block h-full w-full rounded" style={{ background: gradientFor(first.title) }} />}
                />
              </span>
              <span data-vol={`nom-${category.key}`} className="flex min-w-0 flex-1 flex-col">
                <TexteCoupe as="span" texte={category.label} className="truncate font-semibold text-textPrimary" />{' '}
                <span className="text-sm tabular-nums text-textPrimary">{category.count}</span>
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}
