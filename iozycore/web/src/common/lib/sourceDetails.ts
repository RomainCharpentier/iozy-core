import { COVER_IMAGE_ATTRIBUTE_KEY } from './coverImage'
import type { MetadataCandidateDto } from '@/common/types/api'

/** The id of a work at a source ends with "Id" ("bggId"), the same rule as the server (SourceIds). */
function estIdentifiant(cle: string): boolean {
  return cle.endsWith('Id')
}

export function texte(valeur: unknown): string | null {
  return typeof valeur === 'string' && valeur.trim() !== '' ? valeur.trim() : null
}

/**
 * The source ids a work carries (`{ bggId: '822' }`): what names it for
 * `detailsOeuvre`. Empty for a work added by hand.
 */
export function identifiantsSource(attributes: Record<string, unknown> | undefined): Record<string, string> {
  const identifiants: Record<string, string> = {}
  for (const [cle, brut] of Object.entries(attributes ?? {})) {
    const valeur = texte(brut)
    if (valeur !== null && estIdentifiant(cle)) identifiants[cle] = valeur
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
