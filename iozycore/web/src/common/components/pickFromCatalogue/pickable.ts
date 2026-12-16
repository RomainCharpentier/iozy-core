import { coverImageUrlFrom } from '@/common/lib/coverImage'
import { editionDe, numeroDe } from '@/common/lib/attributsTome'
import { collecteParTome } from '@/common/lib/typeDeCollection'
import type { EntityResponse, EntityTypeDto, OwnershipResponse } from '@/common/types/api'

export interface Shelf {
  type: EntityTypeDto
  works: EntityResponse[]
}

/** The volumes of a series the catalogue knows, in the edition that has the most of them. */
export interface KnownVolumes {
  edition: string
  last: number
  covers: Map<number, string | null>
}

export function knownVolumes(entity: EntityResponse): KnownVolumes | null {
  const editions = new Map<string, Map<number, string | null>>()
  for (const variant of entity.variants) {
    const number = numeroDe(variant)
    if (number === null || number < 1 || !Number.isInteger(number)) continue
    const edition = editionDe(variant)
    if (!editions.has(edition)) editions.set(edition, new Map())
    editions.get(edition)!.set(number, coverImageUrlFrom(variant.attributes))
  }
  const [main] = [...editions].sort((a, b) => b[1].size - a[1].size)
  return main ? { edition: main[0], last: Math.max(...main[1].keys()), covers: main[1] } : null
}

/**
 * What the installation knows and the account does not have, by category. A
 * series without any catalogued volume is left out, as on the Catalogue page.
 */
export function shelvesToPick(entities: EntityResponse[], ownerships: OwnershipResponse[], types: EntityTypeDto[]): Shelf[] {
  const owned = new Set(ownerships.filter((o) => o.status === 'OWNED').map((o) => o.entityId))
  return types
    .map((type) => ({
      type,
      works: entities
        .filter((e) => e.entityTypeId === type.id && !owned.has(e.id))
        .filter((e) => !collecteParTome(type.code) || knownVolumes(e) !== null)
        .sort((a, b) => a.title.localeCompare(b.title, 'fr')),
    }))
    .filter((shelf) => shelf.works.length > 0)
}
