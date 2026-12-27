/**
 * Two spellings of a title as one: no case, no accent, "œ" as "oe", and what is
 * neither a letter nor a digit, in any script, as one space. The same rule as
 * TexteRecherche.pourRecherche on the server.
 */
export function comparableText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{M}+/gu, '')
    .toLowerCase()
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
}
