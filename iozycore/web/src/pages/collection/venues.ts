import { coverImageUrlFrom } from '@/common/lib/coverImage'
import type { EntityResponse, OwnershipResponse, WishlistEntryResponse } from '@/common/types/api'

/**
 * "Since when" each object is here: what the backdrop of the collection reads.
 *
 * <h2>Two dates, one single question</h2>
 * An owned volume came on its acquisition date, a wished volume on the date of
 * the wish. These are two columns of two tables, but one single thing from the point
 * of view of the screen: when did this object enter my collection, in the broad
 * sense? Hence a single index, and the ownership wins when both
 * exist - having comes after wanting.
 */
interface Venues {
  parTome: Map<string, string>
  parOeuvre: Map<string, string>
}

export function indexerVenues(ownerships: OwnershipResponse[], envies: WishlistEntryResponse[]): Venues {
  const parTome = new Map<string, string>()
  const parOeuvre = new Map<string, string>()
  for (const o of ownerships) {
    if (o.status !== 'OWNED') continue
    const [venues, id] = o.variantId ? [parTome, o.variantId] : [parOeuvre, o.entityId]
    if (o.acquiredAt > (venues.get(id) ?? '')) venues.set(id, o.acquiredAt)
  }
  // `has` first: an ownership, when it exists, tells better than the wish
  // since when the object is here.
  for (const entree of envies) {
    if (entree.variantId) {
      if (!parTome.has(entree.variantId)) parTome.set(entree.variantId, entree.addedAt)
    } else if (!parOeuvre.has(entree.entityId)) {
      parOeuvre.set(entree.entityId, entree.addedAt)
    }
  }
  return { parTome, parOeuvre }
}

/**
 * The most RECENT arrival among the volumes of a work.
 *
 * This is what moves when a volume is added to an old series - and therefore what
 * one expects to see go to the top. Taking the oldest would do
 * the opposite: a series started two years ago would stay at the bottom whatever is
 * added to it.
 */
function derniereVenue(entity: EntityResponse, venues: Venues): string {
  let derniere = venues.parOeuvre.get(entity.id) ?? ''
  for (const variant of entity.variants) {
    const venue = venues.parTome.get(variant.id)
    if (venue && venue > derniere) derniere = venue
  }
  return derniere
}

/**
 * The cover the collection wears as its backdrop: the one of the work that
 * moved last. The entities are the whole shared catalogue: a work with no
 * arrival date is not in this collection, so it never lends its cover. The
 * works of one day stand by title: the same cover at every opening.
 */
export function couvertureDuMoment(entities: EntityResponse[], venues: Venues): string | null {
  let choix: { venue: string; titre: string; url: string } | null = null
  for (const entity of entities) {
    const venue = derniereVenue(entity, venues)
    const url = venue && coverImageUrlFrom(entity.attributes)
    if (!url) continue
    const ordre = choix ? venue.localeCompare(choix.venue) || choix.titre.localeCompare(entity.title, 'fr') : 1
    if (ordre > 0) choix = { venue, titre: entity.title, url }
  }
  return choix?.url ?? null
}
