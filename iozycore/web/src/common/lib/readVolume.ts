/** "frieren 14": a title, then the number of a volume. */
export function readVolume(text: string): { title: string; number: number } | null {
  const read = /^(.+?)\s+(\d{1,3})$/.exec(text.trim())
  return read ? { title: read[1], number: Number(read[2]) } : null
}
