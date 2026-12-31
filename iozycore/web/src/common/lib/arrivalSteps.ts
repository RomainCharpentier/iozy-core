import type { EntityTypeDto } from '@/common/types/api'

/** The step that asks what one collects. */
export const CHOICE_STEP = 'choix'

/** The covers to answer one by one: mine, wanted, not for me. */
export const SORT_STEP = 'tri'

/** The last step: what the application makes of the works just added. */
export const END_STEP = 'fin'

/** The step is in the address: "back", a reload and a detour by the scanner all come back to it. */
export function stepPath(step: string): string {
  return `/?etape=${encodeURIComponent(step)}`
}

/** The categories of an account, in the order of the installation. All of them when it chose none, or none that is left. */
export function chosenTypes(types: EntityTypeDto[], collections: string[] | null | undefined): EntityTypeDto[] {
  const chosen = types.filter((type) => collections?.includes(type.code))
  return chosen.length > 0 ? chosen : types
}
