import { flushSync } from 'react-dom'

const NOM_DU_VOL = 'vol-jaquette'
/** The cover of a detail page: where a flight from a shelf lands. */
const CIBLE_FICHE = '[data-cible-vol]'
/** The new page is there: its blocks, not the empty box shown while its code loads. */
const PAGE_ARRIVEE = 'main[data-grille] > :not([data-en-attente])'
/** A page that is slower than this fades in on its own: a frozen screen is worse. Above the 300 ms React holds an empty box. */
const ATTENTE_PAGE_MS = 400

export function mouvementReduit(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function attendreLaCible(selecteur: string, delaiMax: number): Promise<HTMLElement | null> {
  return new Promise((resolve) => {
    const depart = Date.now()
    const chercher = () => {
      const cible = document.querySelector<HTMLElement>(selecteur)
      if (cible || Date.now() - depart >= delaiMax) resolve(cible)
      else window.setTimeout(chercher, 16)
    }
    chercher()
  })
}

/** The new page is being put in place: a change of address then belongs to the same movement. */
let miseEnPlace = false
let mouvement = 0

/** Where the next page comes from: the right, the left, or below. */
export type Sens = 'avant' | 'arriere' | 'monte'

/**
 * Runs `afficher` between two pictures of the screen. `data-page` on <html>
 * says to the style sheet that a page changes, not the theme nor the profile.
 */
function croiserLesPages(sens: Sens, afficher: () => Promise<void>): Promise<void> {
  const numero = ++mouvement
  const racine = document.documentElement
  racine.dataset.page = sens
  const transition = document.startViewTransition(async () => {
    miseEnPlace = true
    try {
      await afficher()
      // The page arrives as a whole: its blocks do not fade in a second time.
      for (const bloc of document.querySelectorAll('main[data-grille] > *')) {
        for (const animation of bloc.getAnimations()) {
          if ((animation as CSSAnimation).animationName === 'entree-ecran') animation.finish()
        }
      }
    } finally {
      miseEnPlace = false
    }
  })
  // Cut short by the next one: expected, not an error to report.
  transition.ready.catch(() => {})
  const finir = () => {
    if (numero === mouvement) delete racine.dataset.page
  }
  return transition.finished.then(finir, finir)
}

function sansMouvement(): boolean {
  return miseEnPlace || typeof document.startViewTransition !== 'function' || mouvementReduit()
}

/** Changes page: the old one leaves, the new one takes its place. */
export function changerDePage(afficher: () => void, sens: Sens): void {
  if (sansMouvement()) return afficher()
  void croiserLesPages(sens, async () => {
    flushSync(afficher)
    await attendreLaCible(PAGE_ARRIVEE, ATTENTE_PAGE_MS)
  })
}

/**
 * Changes page while a cover flies to its new place: from the shelf to the
 * detail page, and back.
 *
 * Without the API, or with reduced motion, it is a plain navigation. When the
 * page takes too long to come, the screen only crossfades: a frozen screen is
 * worse than a missing flight, so the wait stays short.
 */
export function naviguerAvecVol(
  source: HTMLElement | null,
  naviguer: () => void,
  selecteurCible: string = CIBLE_FICHE,
): void {
  if (!source || sansMouvement()) return naviguer()
  source.style.setProperty('view-transition-name', NOM_DU_VOL)
  let cible: HTMLElement | null = null
  let etagere: HTMLElement | null = null
  const fini = croiserLesPages('monte', async () => {
    source.style.removeProperty('view-transition-name')
    flushSync(naviguer)
    cible = await attendreLaCible(selecteurCible, 450)
    cible?.style.setProperty('view-transition-name', NOM_DU_VOL)
    // A shelf that was just off screen skips its rendering, and a skipped element cannot be a target.
    etagere = cible?.closest<HTMLElement>('[data-rangee]') ?? null
    etagere?.style.setProperty('content-visibility', 'visible')
  })
  void fini.then(() => {
    cible?.style.removeProperty('view-transition-name')
    etagere?.style.removeProperty('content-visibility')
  })
}

function effacerLesVols(conteneur: HTMLElement): void {
  for (const el of conteneur.querySelectorAll<HTMLElement>('[data-vol]')) el.style.removeProperty('view-transition-name')
}

/** Names what is on screen among the elements marked `data-vol`, so each one moves on its own. */
function nommerLesVols(conteneur: HTMLElement): void {
  for (const el of conteneur.querySelectorAll<HTMLElement>('[data-vol]')) {
    const { top, bottom, height } = el.getBoundingClientRect()
    const visible = height > 0 && bottom > 0 && top < window.innerHeight && el.checkVisibility({ visibilityProperty: true })
    if (visible) el.style.setProperty('view-transition-name', el.dataset.vol!)
  }
}

let dernier: ViewTransition | null = null

/**
 * Changes a page in place while everything marked `data-vol` glides from where
 * it was to where it goes; the rest crossfades. The names live only for the
 * time of the move, so the theme switch and the flight to a work ignore them.
 */
export function changerAvecVols(conteneur: HTMLElement | null, changer: () => void): void {
  if (!conteneur || typeof document.startViewTransition !== 'function' || mouvementReduit()) {
    changer()
    return
  }
  effacerLesVols(conteneur)
  nommerLesVols(conteneur)
  const transition = document.startViewTransition(() => {
    effacerLesVols(conteneur)
    flushSync(changer)
    nommerLesVols(conteneur)
  })
  dernier = transition
  // A second choice cuts the first short: the names are then its own.
  const nettoyer = () => {
    if (dernier === transition) effacerLesVols(conteneur)
  }
  transition.finished.then(nettoyer, nettoyer)
}
