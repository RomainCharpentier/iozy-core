import { flushSync } from 'react-dom'
import { mouvementReduit } from './motion'

/** The cover of a detail page: where a flight from a shelf lands. */
const CIBLE_FICHE = '[data-cible-vol]'
/** The cover waits where it was clicked while its page comes; past this it gives up. */
const ATTENTE_CIBLE_MS = 1200
const DUREE_VOL_MS = 520

/** Where the next page comes from: the right, the left, below, or nowhere while a cover flies to it. */
export type Sens = 'avant' | 'arriere' | 'monte' | 'vol'

let oubli = 0

/**
 * Says to the style sheet, on <html>, which way the blocks of the next page
 * come in. Kept a moment, so a block that waited for the server moves too.
 */
export function direLeSens(sens: Sens): void {
  document.documentElement.dataset.page = sens
  window.clearTimeout(oubli)
  oubli = window.setTimeout(() => delete document.documentElement.dataset.page, 1500)
}

/** The target once it stands still: a scroll put back, or an image that arrives, moves it. */
async function attendreLaCible(selecteur: string): Promise<HTMLElement | null> {
  const depart = Date.now()
  let avant = ''
  while (Date.now() - depart < ATTENTE_CIBLE_MS) {
    const cible = document.querySelector<HTMLElement>(selecteur)
    // A shelf that was just off screen skips its rendering: it would have no place yet.
    cible?.closest<HTMLElement>('[data-rangee]')?.style.setProperty('content-visibility', 'visible')
    const { left, top, width, height } = cible?.getBoundingClientRect() ?? new DOMRect()
    const place = [left, top, width, height].map(Math.round).join()
    if (height > 0 && place === avant) return cible
    avant = place
    await new Promise((suite) => window.setTimeout(suite, 30))
  }
  return null
}

let enVol = false

/** A cover is on its way: the page behind it changes at once. */
export function volEnCours(): boolean {
  return enVol
}

/**
 * Changes page while a cover flies to its new place: from the shelf to the
 * detail page, and back. A copy of the cover flies above the page, so nothing
 * freezes while the page comes.
 */
export function naviguerAvecVol(
  source: HTMLElement | null,
  naviguer: () => void,
  selecteurCible: string = CIBLE_FICHE,
): void {
  const image = source?.querySelector('img')
  if (!source || !image || enVol || mouvementReduit() || typeof source.animate !== 'function') return naviguer()
  const de = source.getBoundingClientRect()
  const copie = document.createElement('img')
  copie.src = image.currentSrc || image.src
  copie.alt = ''
  copie.setAttribute('aria-hidden', 'true')
  const poser = ({ left, top, width, height }: DOMRect, rayon: string) =>
    Object.assign(copie.style, {
      position: 'fixed', left: `${left}px`, top: `${top}px`, width: `${width}px`, height: `${height}px`,
      maxWidth: 'none', objectFit: 'cover', borderRadius: rayon, zIndex: '35', pointerEvents: 'none', transformOrigin: '0 0',
    })
  poser(de, getComputedStyle(source).borderRadius)
  document.body.append(copie)
  enVol = true
  direLeSens('vol')
  naviguer()
  void (async () => {
    const cible = await attendreLaCible(selecteurCible)
    const vers = cible?.getBoundingClientRect()
    enVol = false
    if (!cible || !vers || vers.bottom < 0 || vers.top > window.innerHeight) {
      await copie.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160 }).finished.catch(() => {})
    } else {
      cible.style.visibility = 'hidden'
      poser(vers, getComputedStyle(cible).borderRadius)
      const depart = `translate(${de.left - vers.left}px, ${de.top - vers.top}px) scale(${de.width / vers.width}, ${de.height / vers.height})`
      await copie
        .animate([{ transform: depart }, { transform: 'none' }], { duration: DUREE_VOL_MS, easing: 'cubic-bezier(0.3, 0.7, 0.2, 1)' })
        .finished.catch(() => {})
      cible.style.removeProperty('visibility')
    }
    copie.remove()
    cible?.closest<HTMLElement>('[data-rangee]')?.style.removeProperty('content-visibility')
  })()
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
 * time of the move, so the theme switch ignores them.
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
