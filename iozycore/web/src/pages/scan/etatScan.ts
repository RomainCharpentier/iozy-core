import { editionDe, numeroDe } from '@/common/lib/attributsTome'
import type { EditionProgressDto, VariantDto, WorkDto } from '@/common/types/api'

/** Where a scanned volume stands for the collector: the first step of a scan in a shop. */
export type EtatScan = 'A_TOI' | 'DANS_TA_LISTE' | 'PAS_CHEZ_TOI'

export const LIBELLES_ETAT_SCAN: Record<EtatScan, string> = {
  A_TOI: 'À toi',
  DANS_TA_LISTE: 'Dans ta liste',
  PAS_CHEZ_TOI: 'Pas chez toi',
}

/**
 * Reads the scanned volume in its work: owned, in "Mes manques" (wished, or
 * missing from a series one continues), or neither. A work IozyCore does not
 * know yet, or a volume its work does not list, is not here.
 *
 * The elements of a work are those of ONE edition, told by their volumes. When
 * the scanned one is another edition of the work, its own volumes answer.
 */
export function etatScan(
  oeuvre: WorkDto | null,
  volumeNumber: number | undefined,
  edition = '',
  editions: EditionProgressDto[] = [],
  tomes: VariantDto[] = [],
  voulus: ReadonlySet<string> = new Set(),
): EtatScan {
  const element = oeuvre?.elements.find((e) => (volumeNumber === undefined ? e.key === 'work' : e.number === volumeNumber))
  const nom = edition.trim().toLowerCase()
  const cle = (source: string) => source.trim().toLowerCase()
  const groupe = nom ? editions.find((e) => e.sourceEditions.some((source) => cle(source) === nom)) : undefined
  const duGroupe = (tome: VariantDto) => !!groupe?.sourceEditions.some((source) => cle(source) === cle(editionDe(tome)))
  // An unnumbered volume (a box set) is listed whatever its edition.
  const listes = new Set(oeuvre?.elements.filter((e) => e.number !== null).map((e) => e.variantId))
  const autreEdition = tomes.some((tome) => listes.has(tome.id) && !duGroupe(tome))
  if (groupe && volumeNumber !== undefined && autreEdition) {
    if (groupe.ownedVolumeNumbers.includes(volumeNumber)) return 'A_TOI'
    return tomes.some((tome) => voulus.has(tome.id) && numeroDe(tome) === volumeNumber && duGroupe(tome)) ? 'DANS_TA_LISTE' : 'PAS_CHEZ_TOI'
  }
  if (!element) return 'PAS_CHEZ_TOI'
  if (element.state === 'OWNED') return 'A_TOI'
  return element.state === 'WANTED' || element.countedAsMissing ? 'DANS_TA_LISTE' : 'PAS_CHEZ_TOI'
}
