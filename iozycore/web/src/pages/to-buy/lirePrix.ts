/** "7,20" -> 7.2; null for an empty field; NaN for what is not a price. */
export function lirePrix(saisie: string): number | null {
  const texte = saisie.trim().replace(/\s/g, '').replace(',', '.')
  if (texte === '') return null
  const montant = Number(texte)
  return Number.isFinite(montant) && montant >= 0 && montant <= 100_000 ? Math.round(montant * 100) / 100 : Number.NaN
}
