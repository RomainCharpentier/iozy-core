import { formaterEuros } from '@/common/lib/formats'
import type { UnitPriceDto } from '@/common/types/api'
import type { Fait } from './faitsDeLOeuvre'

/** "14,90 € neuf · ≈ 5,50 € occasion": the second-hand price is a median of listings, so it carries "≈". */
function deuxPrix(neuf: number | null, occasion: number | null): string {
  return [
    neuf === null ? 'neuf inconnu' : `${formaterEuros(neuf)} neuf`,
    occasion === null ? 'occasion inconnue' : `≈ ${formaterEuros(occasion)} occasion`,
  ].join(' · ')
}

/**
 * The prices on the page of a work (owner, 2026-12-10): what the owned items
 * are worth, new and second-hand, and the two prices of one item of the
 * edition shown. A price nobody knows is said, never written as zero; with no
 * price at all, nothing is shown.
 *
 * <p>A group with no price on one side leaves its items out of that side:
 * "Ce que tu as vaut" then adds the known prices only, and says so with "≈".
 *
 * @param groupe the edition shown on the page (`''` without one); null to take the first
 */
export function faitsDeValeur(prix: UnitPriceDto[], groupe: string | null): Fait[] {
  if (prix.length === 0) return []
  const faits: Fait[] = []
  const possedes = prix.reduce((s, p) => s + p.ownedCount, 0)
  if (possedes > 0) {
    const somme = (cote: 'newPrice' | 'usedPrice') => {
      const connus = prix.filter((p) => p[cote] !== null && p.ownedCount > 0)
      if (connus.length === 0) return null
      return { montant: connus.reduce((s, p) => s + (p[cote] ?? 0) * p.ownedCount, 0), partiel: connus.reduce((s, p) => s + p.ownedCount, 0) < possedes }
    }
    const neuf = somme('newPrice')
    const occasion = somme('usedPrice')
    faits.push({
      libelle: 'Ce que tu as vaut',
      large: true,
      valeur: [
        neuf === null ? 'neuf inconnu' : `${neuf.partiel ? '≈ ' : ''}${formaterEuros(neuf.montant)} neuf`,
        occasion === null ? 'occasion inconnue' : `≈ ${formaterEuros(occasion.montant)} occasion`,
      ].join(' · '),
    })
  }
  const unite = prix.find((p) => p.group === groupe) ?? prix[0]
  faits.push({ libelle: 'Prix d’un tome', large: true, valeur: deuxPrix(unite.newPrice, unite.usedPrice) })
  return faits
}
