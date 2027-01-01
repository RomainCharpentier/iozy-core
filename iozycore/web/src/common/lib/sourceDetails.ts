import { COVER_IMAGE_ATTRIBUTE_KEY } from './coverImage'
import type { MetadataCandidateDto } from '@/common/types/api'

/** The keys under which the provider id lives, depending on the collection
 * type (see the internals of useBrouillonInspecteur). */
export const CLES_IDENTIFIANT = ['malId', 'igdbId', 'bggId']

export function texte(valeur: unknown): string | null {
  return typeof valeur === 'string' && valeur.trim() !== '' ? valeur.trim() : null
}

/**
 * The source ids a work carries (`{ bggId: '822' }`): what names it for
 * `detailsOeuvre`. Empty for a work added by hand.
 */
export function identifiantsSource(attributes: Record<string, unknown> | undefined): Record<string, string> {
  const identifiants: Record<string, string> = {}
  for (const cle of CLES_IDENTIFIANT) {
    const valeur = texte(attributes?.[cle])
    if (valeur !== null) identifiants[cle] = valeur
  }
  return identifiants
}

/** One source gives them the same id: the same work, whatever the titles. */
export function sameSourceWork(a: Record<string, unknown>, b: Record<string, unknown>): boolean {
  const [x, y] = [identifiantsSource(a), identifiantsSource(b)]
  return Object.keys(x).some((cle) => x[cle] === y[cle])
}

/** One source gives them two ids: two works, even under one title ("Resident Evil 4", 2005 and 2023). */
export function otherSourceWork(a: Record<string, unknown>, b: Record<string, unknown>): boolean {
  const [x, y] = [identifiantsSource(a), identifiantsSource(b)]
  return !sameSourceWork(a, b) && Object.keys(x).some((cle) => cle in y)
}

/**
 * A search candidate completed with the details of its work (batch 160).
 *
 * <p>The candidate always wins: a detail only fills what the search left
 * empty. The cover of the details becomes the `imageUrl` of the candidate, so
 * every reader of a candidate finds it at the usual place.
 */
export function avecDetails(candidat: MetadataCandidateDto, details: Record<string, unknown>): MetadataCandidateDto {
  const { [COVER_IMAGE_ATTRIBUTE_KEY]: couverture, ...autres } = details
  return {
    ...candidat,
    imageUrl: candidat.imageUrl ?? texte(couverture),
    attributes: { ...autres, ...candidat.attributes },
  }
}
