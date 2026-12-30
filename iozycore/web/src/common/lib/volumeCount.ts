/** What the server takes in one import. */
export const MAX_VOLUMES = 500

/** The text is a number of volumes one can have. */
export function isVolumeCount(text: string): boolean {
  const count = Number(text)
  return Number.isInteger(count) && count >= 1 && count <= MAX_VOLUMES
}
