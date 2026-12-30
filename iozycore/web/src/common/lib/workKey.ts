import { comparableText } from './comparableText'

/** The same title can be a manga and a game: they are two works. */
export function workKey(work: { entityTypeId: string; title: string }): string {
  return `${work.entityTypeId} ${comparableText(work.title)}`
}
