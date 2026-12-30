import { colorVarFor, UNIVERSE_PALETTE } from '@/common/lib/entityTypeVisuals'
import type { ActivityTileDto } from '@/common/types/share'

const VERB = { ADDED: 'a ajouté', RATED: 'a noté', FINISHED: 'a terminé' }
/** What a news says its friend did. */
export const whatOf = (tile: ActivityTileDto) => (tile.kind === 'RATED' && tile.rating === null ? 'a commenté' : VERB[tile.kind])

/** One colour per friend, so that a face without a photo is told apart. */
export function friendColors(tiles: ActivityTileDto[]): Map<string, string> {
  const pseudos = [...new Set(tiles.map((tile) => tile.who.pseudo))].sort()
  return new Map(pseudos.map((pseudo, i) => [pseudo, colorVarFor(UNIVERSE_PALETTE[i % UNIVERSE_PALETTE.length].key)]))
}

/** What several friends say of one work goes together, the newest work first. */
export function byWork(tiles: ActivityTileDto[]): ActivityTileDto[][] {
  const works = new Map<string, ActivityTileDto[]>()
  for (const tile of tiles) works.set(tile.entityId, [...(works.get(tile.entityId) ?? []), tile])
  return [...works.values()]
}
