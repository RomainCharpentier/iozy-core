import { createContext, useEffect, useRef, useSyncExternalStore } from 'react'
import { annoncerChoix } from './preferencesCompte'

/** "What the system says", or less motion whatever it says. Kept on this device and on the account. */
export type PreferenceMouvement = 'system' | 'reduced'

const STORAGE_KEY = 'iozycore.motion'
const abonnes = new Set<() => void>()

function lireStocke(): PreferenceMouvement {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === 'reduced' ? 'reduced' : 'system'
  } catch {
    return 'system'
  }
}

let courante = lireStocke()

/** Writes the choice on <html>, where the style sheet reads it (see index.css). */
export function appliquerMouvement(): void {
  if (courante === 'reduced') document.documentElement.dataset.mouvement = 'reduit'
  else delete document.documentElement.dataset.mouvement
}

/** Announced for the account when it changes, unless it comes from the account itself. */
export function setMouvement(preference: PreferenceMouvement, { annoncer = true } = {}): void {
  const changement = preference !== courante
  courante = preference
  try {
    window.localStorage.setItem(STORAGE_KEY, preference)
  } catch {
    // Kept for this visit only.
  }
  appliquerMouvement()
  for (const rappel of abonnes) rappel()
  if (annoncer && changement) annoncerChoix({ motion: preference === 'reduced' ? 'REDUCED' : 'SYSTEM' })
}

export function useMouvement(): PreferenceMouvement {
  return useSyncExternalStore((rappel) => {
    abonnes.add(rappel)
    return () => abonnes.delete(rappel)
  }, () => courante)
}

const vues = new Set<string>()

/** False on a page already seen since the app was loaded: its covers and its big number are there at once. */
export const PremiereVisite = createContext(true)

/** A page counts as seen once left, so what comes late from the server still arrives softly the first time. */
export function usePremiereVisite(pathname: string): boolean {
  const ici = useRef(pathname)
  useEffect(() => {
    if (ici.current === pathname) return
    vues.add(ici.current)
    ici.current = pathname
  }, [pathname])
  return !vues.has(pathname)
}

export function mouvementReduit(): boolean {
  if (courante === 'reduced') return true
  return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}
