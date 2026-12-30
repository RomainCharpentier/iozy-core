/** The controls of the search page: one height, on the colour of the cover behind them. */
const BASE =
  'inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full font-semibold whitespace-nowrap transition active:scale-[0.98] disabled:opacity-50 lg:min-h-[46px]'
const QUIET = 'bg-textPrimary/11 text-textPrimary hover:bg-textPrimary/20'

export const PILL = `${BASE} ${QUIET} px-4.5`
export const PILL_VIVID = `${BASE} bg-vive px-5 text-encreVive`
/** A choice in a row; the chosen one is plain. */
export const choicePill = (chosen: boolean) => `${BASE} px-4.5 ${chosen ? 'bg-textPrimary text-background' : QUIET}`
export const roundPill = (chosen = false) => `${BASE} w-11 lg:w-[46px] ${chosen ? 'bg-textPrimary text-background' : QUIET}`
