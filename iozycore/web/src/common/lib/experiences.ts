import type { EntityTypeDto, ExperienceResponse } from '@/common/types/api'

/**
 * Experiences, said in French.
 *
 * <h2>The flaw</h2>
 * An experience carries a code (`READ`, `PLAYED`, `FINISHED`...) that the
 * collection type declares (see EntityType.allowedExperienceTypes). The editor
 * of the detail page displayed this code as it is: "READ", "IN_PROGRESS",
 * "ABANDONED" chips in the middle of an entirely French screen - the
 * vocabulary of the database, not the one of the person reading.
 *
 * <h2>What this module does not do</h2>
 * An unknown code (a type created by hand with its own experiences) is
 * rendered as it is rather than translated at random: a raw word is better
 * than a wrong word.
 */
const LIBELLES: Record<string, string> = {
  READ: 'Lu',
  IN_PROGRESS: 'En cours',
  ABANDONED: 'Abandonné',
  FINISHED: 'Terminé',
  PLAYED: 'Joué',
  WATCHED: 'Vu',
  LISTENED: 'Écouté',
}

/** What is done comes first, given up last: the server gives a set, in no order. A code of one's own stays between. */
const ORDER = ['READ', 'WATCHED', 'LISTENED', 'FINISHED', 'PLAYED', '', 'IN_PROGRESS', 'ABANDONED']

export function doneFirst(codes: string[]): string[] {
  const place = (code: string) => (ORDER.includes(code.toUpperCase()) ? ORDER.indexOf(code.toUpperCase()) : ORDER.indexOf(''))
  return [...codes].sort((a, b) => place(a) - place(b))
}

/** "Lu", "Joué", "Terminé" - or the code itself if it is not known. */
export function libelleExperienceType(code: string): string {
  return LIBELLES[code.toUpperCase()] ?? code
}

/**
 * What "I already know it" is for this category: the experience to record, and its word ("lu").
 * null when the category records nothing that is done. One has played a video game, finished or not.
 */
export function alreadyDone(type: EntityTypeDto | undefined): { code: string; word: string } | null {
  const code = doneFirst(type?.allowedExperienceTypes ?? []).find((c) => !['IN_PROGRESS', 'ABANDONED'].includes(c.toUpperCase()))
  if (!code) return null
  return { code, word: type!.code === 'VIDEO_GAME' && code === 'FINISHED' ? 'joué' : libelleExperienceType(code).toLowerCase() }
}

/** The way back, for the form of a category: "Lu" is stored as READ, a word of one's own as it is. */
export function experienceCode(name: string): string {
  return Object.keys(LIBELLES).find((code) => LIBELLES[code].toLowerCase() === name.toLowerCase()) ?? name
}

/**
 * The title of the "experiences" row of a detail page, in the vocabulary of
 * the type: "Lectures" only fits what is read, and the detail page of a video
 * game displayed it anyway. A type that is played has games; a type that we
 * cannot name has experiences, a neutral word rather than a wrong word.
 */
export function libelleSectionExperiences(codes: string[]): string {
  const majuscules = codes.map((c) => c.toUpperCase())
  if (majuscules.includes('READ')) return 'Lectures'
  if (majuscules.includes('WATCHED')) return 'Visionnages'
  if (majuscules.includes('LISTENED')) return 'Écoutes'
  if (majuscules.includes('PLAYED') || majuscules.includes('FINISHED')) return 'Parties'
  return 'Expériences'
}

/**
 * The one experience that carries my rating and my review of the WHOLE work: the
 * latest that says something, or else the latest. Those of one volume are read apart.
 */
export function myReviewOf(experiences: ExperienceResponse[]): ExperienceResponse | undefined {
  const whole = experiences.filter((e) => !e.variantId).sort((a, b) => b.occurredAt.localeCompare(a.occurredAt) || a.id.localeCompare(b.id))
  return whole.find((e) => e.rating !== null || e.comment) ?? whole[0]
}

/** My rating of each work: the one its page shows. A work without one is not in the map. */
export function ratingsOf(experiences: ExperienceResponse[]): Map<string, number> {
  const parOeuvre = new Map<string, ExperienceResponse[]>()
  for (const e of experiences) parOeuvre.set(e.entityId, [...(parOeuvre.get(e.entityId) ?? []), e])
  const notes = new Map<string, number>()
  for (const [id, siennes] of parOeuvre) {
    const note = myReviewOf(siennes)?.rating ?? null
    if (note !== null) notes.set(id, note)
  }
  return notes
}
