/**
 * What makes two titles the same one: letters of any script, digits and "+"
 * ("Citrus +" is not "Citrus"), without case, accents, punctuation or spaces
 * ("SPY×FAMILY" is "Spy x Family").
 */
export function titleKey(title: string): string {
  return title
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .normalize('NFC')
    .toLowerCase()
    .replace(/×/g, 'x')
    .replace(/[^\p{L}\p{N}+]+/gu, '')
}

/** The start of its first word, for a wide search. shortcut: "×××HOLiC" is not found by "xxx"; upgrade by reading × as x on the server. */
export function firstLetters(title: string): string {
  return (/[\p{L}\p{N}]+/u.exec(title)?.[0] ?? title).slice(0, 3)
}
