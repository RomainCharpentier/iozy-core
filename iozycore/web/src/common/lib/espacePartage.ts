import type { SharedSpaceDto } from '@/common/types/share'

/** The words of the public page, kept pure for tests. */

/** "12 œuvres · 3 catégories · 4 envies · en lecture seule"; its owner can act on it, so no "lecture seule". */
export function resumeEspace(data: SharedSpaceDto, lectureSeule = true): string {
  const objets = data.collection.reduce((n, u) => n + u.items.length, 0)
  const categories = data.collection.length
  const envies = data.wishlist.length
  const morceaux = [`${objets} œuvre${objets > 1 ? 's' : ''}`]
  if (categories > 0) morceaux.push(`${categories} catégorie${categories > 1 ? 's' : ''}`)
  morceaux.push(`${envies} envie${envies > 1 ? 's' : ''}`)
  if (lectureSeule) morceaux.push('en lecture seule')
  return morceaux.join(' · ')
}

/** The cover of the backdrop: the first cover shown. */
export function jaquetteDeFond(data: SharedSpaceDto | undefined): string | null {
  if (!data) return null
  const premiere = [...data.favorites, ...data.collection.flatMap((u) => u.items), ...data.wishlist].find(
    (oeuvre) => oeuvre.coverImageUrl,
  )
  return premiere?.coverImageUrl ?? null
}
