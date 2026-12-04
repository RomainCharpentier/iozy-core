import { estBienCouvert } from '@/common/lib/couverture'
import { formaterEuros } from '@/common/lib/formats'
import type { MonthSpendingDto } from '@/common/types/api'

/**
 * What the large slot of the month says (A-28): a zero is never written in
 * large type, and neither is a total that leaves out too many purchases.
 * <ul>
 *   <li>nothing bought: a word, "Rien encore.";</li>
 *   <li>bought, but no price noted: a word, "Sans prix.";</li>
 *   <li>bought for free (prices of zero): a word, "Rien dépensé.";</li>
 *   <li>under 80 % of purchases with a price: the amount, smaller, with "≈";</li>
 *   <li>otherwise: the amount, as big as it gets.</li>
 * </ul>
 * The line under it (`detailDepense`) says what it counts.
 */
export function grandeLigneDuMois(mois: Pick<MonthSpendingDto, 'spent' | 'pricedCount' | 'unpricedCount'>):
  | { genre: 'mot'; texte: string }
  | { genre: 'montant'; texte: string; complet: boolean } {
  const total = mois.pricedCount + mois.unpricedCount
  if (total === 0) return { genre: 'mot', texte: 'Rien encore.' }
  if (mois.pricedCount === 0) return { genre: 'mot', texte: 'Sans prix.' }
  if (mois.spent === 0) return { genre: 'mot', texte: 'Rien dépensé.' }
  return estBienCouvert(mois.pricedCount, total)
    ? { genre: 'montant', texte: formaterEuros(mois.spent), complet: true }
    : { genre: 'montant', texte: `≈ ${formaterEuros(mois.spent)}`, complet: false }
}
