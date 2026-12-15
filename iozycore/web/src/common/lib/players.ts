function nombre(valeur: unknown): number | null {
  return typeof valeur === 'number' && valeur > 0 ? valeur : null
}

/** "2 à 4", from what the source gave; null when it says nothing. */
export function joueurs(attributes: Record<string, unknown>): string | null {
  const min = nombre(attributes.minPlayers)
  const max = nombre(attributes.maxPlayers)
  if (min && max) return min === max ? `${min}` : `${min} à ${max}`
  return min ? `${min} et plus` : max ? `Jusqu'à ${max}` : null
}
