import type { ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { BandeauVisite } from './BandeauVisite'
import { BarreDuHaut } from './BarreDuHaut'
import { BarreOnglets } from './BarreOnglets'
import { EnTeteMobile } from './EnTeteMobile'
import { VoileDuHaut } from './VoileDuHaut'
import { PiedDePage } from './PiedDePage'
import { FondPleinCadre, PleinCadreProvider } from '@/common/components/pleinCadre/PleinCadre'
import { useRefusDeVisite } from '@/common/hooks/useRefusDeVisite'
import { usePreferencesCompte } from '@/common/hooks/usePreferencesCompte'
import { PremiereVisite, usePremiereVisite } from '@/common/lib/motion'
import { useKeepPocketCopy } from '@/common/hooks/useKeepPocketCopy'

/** Single switch point between the thumb bar (BarreOnglets, at the bottom,
 * fixed) and the top bar (BarreDuHaut, floating at the top) - see
 * BarreOnglets.tsx (`lg:!hidden`) and BarreDuHaut.tsx (`max-lg:!hidden`),
 * which each apply this same Tailwind value (`lg` = 1024px) independently:
 * the two are never visible at the same time, without depending on a JS
 * state. 1024 and no longer 768 since lot 210: the five destinations, the
 * search field and the avatar of the glass bar do not fit in 768 px. */
const NAV_BREAKPOINT_PX = 1024

/**
 * One width for every page, the bar included (`--largeur-page`, index.css):
 * pages that went up to 1840 px next to others at 1320 moved the edges at each
 * click, and filled a large screen from side to side (owner, 2026-12-30).
 *
 * The tools (forms, settings, lists of links) keep a 760 px column in the
 * middle: a field or a line of text reads worse when wide.
 */
const CONTAINER_CLASS =
  'grid grid-cols-[1fr_min(100%_-_32px,var(--largeur-page))_1fr] md:grid-cols-[1fr_min(100%_-_48px,var(--largeur-page))_1fr]'
const TOOL_CLASS = '[--largeur-page:760px]'

/**
 * What a FULL-WIDTH band must carry to cross the whole screen, and
 * what its content must carry to stay aligned with the rest of the page.
 *
 * <h2>A three-column grid, and not a `100vw`</h2>
 * `<main>` is a `1fr | content | 1fr` grid: every child falls into the
 * middle column (see the `main[data-grille] > *` rule in index.css), and
 * the one that carries `col-span-full` takes up all three. No `vw` unit comes
 * into play - and it is precisely `100vw` that counts the scrollbar and
 * makes the page overflow by ~15px, the class of bug fixed in Batch 10. The
 * grid only knows the width that is really available.
 *
 * <h2>Why the default rule lives in `@layer base`</h2>
 * Written as a utility (`*:col-start-2`), it would win over the
 * child's `col-span-full`: the parent's selector (`.x > *`) is more
 * specific than the child's class. Placed in the `base` layer, it
 * systematically comes AFTER the utilities in the layer cascade -
 * same reasoning as the hover rule already present in index.css.
 */
export const CLASSE_BANDE_PLEINE_LARGEUR = 'col-span-full'

/** The inner container of a full-width band: brings its content back to
 *  the exact width of the middle column, so that nothing shifts
 *  compared to the rest of the page.
 *
 *  Goes through `--largeur-page`, like the page itself: hard-coded, it
 *  would shift on a screen of another width. */
export const CLASSE_CONTENU_BANDE =
  'mx-auto w-[calc(100%_-_32px)] md:w-[min(100%_-_48px,var(--largeur-page))]'

/** The pages made of covers, by their address; every other screen is a tool. */
const COVER_PAGES = ['/', '/add', '/collection', '/friends', '/profile', '/apercu']
const COVER_SECTIONS = ['/entity/', '/releases', '/to-buy', '/tier-lists/', '/u/', '/year/']

function isTool(pathname: string): boolean {
  return !COVER_PAGES.includes(pathname) && !COVER_SECTIONS.some((section) => pathname.startsWith(section))
}

/** Root layout: scrollable content + navigation, mobile (BarreOnglets,
 * fixed at the bottom) or desktop (BarreDuHaut, floating at the top) depending on the width -
 * never both (see NAV_BREAKPOINT_PX). The clearance for the thumb bar
 * (height of the bar + bottom safe-area) is carried by the FOOTER and
 * not by `<main>`: the footer is what ends the page, and the space must be
 * under it so that the version is not read behind the fixed bar. On
 * desktop, there is no bar to clear, hence the lower value. */
export function AppShell({ children }: { children: ReactNode }) {
  const { pathname } = useLocation()
  const premiere = usePremiereVisite(pathname)
  // Here because it is the only component that wraps ALL the
  // private screens: a visit refusal must be explained wherever it comes from.
  useRefusDeVisite()
  // The theme, the accent and the title languages follow the account (lot 218).
  usePreferencesCompte()
  // The copy read by the offline screen (see OfflinePocket), kept fresh while online.
  useKeepPocketCopy()
  return (
    // No background here: the page is painted by the full-screen backdrop
    // (FondPleinCadre, fixed under everything), the cover of the moment.
    <PleinCadreProvider>
    <div className="min-h-screen">
      <FondPleinCadre />
      <VoileDuHaut />
      <BarreDuHaut />
      <EnTeteMobile />
      {/* Below the headers and outside `<main>`: it is information about the
          SESSION, not about the page - it must neither scroll with the content nor
          enter the grid that lays it out. Renders nothing outside a visit. */}
      <BandeauVisite />
      {/* `data-grille` is what the base rule of index.css targets to place
          each child in the middle column. An attribute rather than a
          class: it says what the element IS (a page grid), not what
          it looks like, and nothing can replace it by accident when
          rewriting a className. */}
      {/* Keyed by the pathname: a new screen is a new element, so its blocks
          get their entrance (see the `main[data-grille] > *` animation in
          index.css) even when two addresses share the same page component
          - two detail pages in a row, for instance. A search parameter is
          not a new screen and does not remount anything. */}
      <main key={pathname} data-grille data-deja-vue={premiere ? undefined : ''} className={`${CONTAINER_CLASS} ${isTool(pathname) ? TOOL_CLASS : ''} pt-6 pb-6`}>
        <PremiereVisite.Provider value={premiere}>{children}</PremiereVisite.Provider>
      </main>
      {/* The clearance for the thumb bar moved from `main` to this footer:
          it is now the last element of the page, and the space must
          be UNDER it - otherwise the version would be read behind the fixed bar. The
          total document bottom does not change. */}
      <PiedDePage />
      <BarreOnglets />
    </div>
    </PleinCadreProvider>
  )
}

// Exported only so that tests/tools can align on the same
// switch point as TabBar/DesktopHeader without duplicating it by hand.
export { NAV_BREAKPOINT_PX }
