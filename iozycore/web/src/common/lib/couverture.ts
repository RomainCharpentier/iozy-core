import { formaterEuros } from './formats'

/**
 * A number says what it covers (A-28).
 *
 * <p>A total computed from known prices is only as true as the share of
 * objects that have a price. "29,80 €" shown in large type, when 2 objects out
 * of 96 have a price, reads as the value of the whole collection: it is wrong.
 * So below this share, the number is not shown in large type: it becomes a
 * sentence that says what it covers.
 */
export const SEUIL_COUVERTURE = 0.8

/** Enough objects have a price for the total to be shown in large type. */
export function estBienCouvert(avecPrix: number, total: number): boolean {
  return total > 0 && avecPrix / total >= SEUIL_COUVERTURE
}

function objets(n: number): string {
  return `${n} objet${n > 1 ? 's' : ''}`
}

/** "≈ 1 074,00 €" - an estimate carries its sign; an exact total does not. */
export function montantEstime(montant: number, avecPrix: number, total: number): string {
  return avecPrix === total ? formaterEuros(montant) : `≈ ${formaterEuros(montant)}`
}

/** "Prix connu pour 132 objets sur 145", or "pour tes 145 objets" when all are known. */
export function ligneCouverture(avecPrix: number, total: number): string {
  if (avecPrix === total) return total > 1 ? `Prix connu pour tes ${total} objets` : 'Prix connu pour ton objet'
  return `Prix connu pour ${avecPrix} ${avecPrix > 1 ? 'objets' : 'objet'} sur ${total}`
}

/**
 * The sentence that replaces a number covering too little:
 * "Le prix neuf n'est connu que pour 2 de tes 96 objets : 29,80 € pour ceux-là."
 *
 * @param prix which price: the new one, or the second-hand one
 */
export function phraseCouverture(montant: number, avecPrix: number, total: number, prix: 'neuf' | 'occasion' = 'neuf'): string {
  const nom = prix === 'neuf' ? 'prix neuf' : 'prix d’occasion'
  if (avecPrix === 0) return `Aucun ${nom} connu pour tes ${objets(total)}\u00a0: pas de valeur à donner.`
  return `Le ${nom} n’est connu que pour ${avecPrix} de tes ${objets(total)}\u00a0: ${formaterEuros(montant)} pour ${avecPrix > 1 ? 'ceux-là' : 'celui-là'}.`
}
