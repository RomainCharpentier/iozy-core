import { estBienCouvert, ligneCouverture, montantEstime, phraseCouverture } from '@/common/lib/couverture'
import { grouperLignes } from '@/common/lib/groupesAAcheter'
import { isoLocal } from '@/common/lib/releaseDate'
import type { CollectionValueDto, ToBuyLineDto } from '@/common/types/api'

/** "valeur": the new price of the collection, with what it covers (A-28). */
export function valueReply(v: CollectionValueDto): { title: string; detail: string } {
  const [priced, total] = [v.pricedOwnershipCount, v.totalActiveOwnershipCount]
  return estBienCouvert(priced, total)
    ? { title: `${montantEstime(v.totalKnownValue, priced, total)} en neuf`, detail: ligneCouverture(priced, total) }
    : { title: 'Valeur de ta collection', detail: phraseCouverture(v.totalKnownValue, priced, total) }
}

/** "manques": the next volume of each series one continues, never the whole gap (A-19). */
export function missingReply(lines: ToBuyLineDto[]): string {
  const { sortis, suite } = grouperLignes(lines, isoLocal(new Date()))
  const n = new Set([...sortis, ...suite].filter((l) => l.elements[0]?.number != null).map((l) => l.entityId)).size
  return n === 0 ? 'Aucun tome ne te manque' : n === 1 ? '1 prochain tome te manque' : `${n} prochains tomes te manquent`
}
