/**
 * What makes two titles the same one: letters of any script, digits and "+"
 * ("Citrus +" is not "Citrus"), without case, accents or punctuation.
 */
export function titleKey(title: string): string {
  return title
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .normalize('NFC')
    .toLowerCase()
    .replace(/×/g, 'x')
    .replace(/[^\p{L}\p{N}+]+/gu, ' ')
    .trim()
}
