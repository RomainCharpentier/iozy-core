import type { WorkDto } from '@/common/types/api'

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
 */
export function etatScan(oeuvre: WorkDto | null, volumeNumber: number | undefined): EtatScan {
  const element = oeuvre?.elements.find((e) => (volumeNumber === undefined ? e.key === 'work' : e.number === volumeNumber))
  if (!element) return 'PAS_CHEZ_TOI'
  if (element.state === 'OWNED') return 'A_TOI'
  return element.state === 'WANTED' || element.countedAsMissing ? 'DANS_TA_LISTE' : 'PAS_CHEZ_TOI'
}
