import type { OwnershipResponse, YearlyRecapDto, YearWorkDto } from '@/common/types/api'

export interface YearMonth {
  name: string
  works: YearWorkDto[]
}

/** The works of the year under the months they came in, the last month first. A series bought over several months is in each of them. */
export function monthsOf(recap: YearlyRecapDto, ownerships: OwnershipResponse[]): YearMonth[] {
  const works = new Map(recap.works.map((work) => [work.entityId, work]))
  const months = new Map<number, Map<string, number>>()
  for (const { entityId, acquiredAt } of ownerships) {
    if (!works.has(entityId) || Number(acquiredAt.slice(0, 4)) !== recap.year) continue
    const month = Number(acquiredAt.slice(5, 7))
    const counts = months.get(month) ?? new Map<string, number>()
    months.set(month, counts.set(entityId, (counts.get(entityId) ?? 0) + 1))
  }
  return [...months]
    .sort(([a], [b]) => b - a)
    .map(([month, counts]) => {
      const name = new Date(recap.year, month - 1, 1).toLocaleDateString('fr-FR', { month: 'long' })
      return {
        name: name[0].toUpperCase() + name.slice(1),
        works: [...counts]
          .map(([id, count]) => ({ ...works.get(id)!, count }))
          .sort((a, b) => b.count - a.count || a.title.localeCompare(b.title, 'fr')),
      }
    })
}
