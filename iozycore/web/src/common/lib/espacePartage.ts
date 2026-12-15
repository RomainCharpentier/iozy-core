import type { SharedCollectionItemDto, SharedSpaceDto } from '@/common/types/share'

/** The words of the profile, kept pure for tests. */

export function nombreDe(n: number, mot: string): string {
  return `${n} ${mot}${n > 1 ? 's' : ''}`
}

/**
 * The lines under a cover: "6 tomes sur 16", then the edition, "Kurokawa".
 * The total only when it is really known - never an "X sur ?" nor a guess.
 */
export function lignesCollection(item: SharedCollectionItemDto): string[] {
  const progression =
    item.totalVolumes !== null
      ? `${nombreDe(item.ownedVolumeCount, 'tome')} sur ${item.totalVolumes}`
      : item.ownedVolumeCount > 0
        ? nombreDe(item.ownedVolumeCount, 'tome')
        : null
  return [progression, item.editions.join(' · ')].filter((ligne): ligne is string => !!ligne)
}

/** Nothing to show: the server answers 404 to a visitor, so only the owner meets this page. */
export function showsNothing(data: SharedSpaceDto): boolean {
  return data.collection.length === 0 && data.wishlist.length === 0 && data.favorites.length === 0
}

const MOIS = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' })

/** "juillet 2025" from "2025-07" or "2025-07-03", read as a local date. */
export function moisDe(iso: string): string {
  const [annee, mois] = iso.split('-').map(Number)
  if (!annee || !mois) return iso
  return MOIS.format(new Date(annee, mois - 1, 1))
}

/** The cover of the backdrop: the first cover shown. */
export function jaquetteDeFond(data: SharedSpaceDto | undefined): string | null {
  if (!data) return null
  const premiere = [...data.favorites, ...data.collection.flatMap((u) => u.items), ...data.wishlist].find(
    (oeuvre) => oeuvre.coverImageUrl,
  )
  return premiere?.coverImageUrl ?? null
}
