import { useEffect, useState } from 'react'

/**
 * What the user chose to see in Ma collection, remembered from one visit to
 * the next.
 *
 * <p>The filter and the view describe a HABIT: nobody wants to ask for them again
 * at each opening.
 *
 * <p>Local and not on the server side: it is a display setting specific to
 * this device, like the theme and the composition of titles (see lib/theme and
 * lib/titleLanguage, whose pattern this module follows).
 */
export type FiltreCollection = 'tout' | 'completer' | 'suivies' | 'envies'
/** How Ma collection is drawn: shelves with spines, large covers, small covers, or a list. */
export type AffichageCollection = 'jaquettes' | 'etageres' | 'compact' | 'lignes'

interface PreferencesCollection {
  filtre: FiltreCollection
  affichage: AffichageCollection
  /** The column that sorts the list, "-" in front when reversed. The list knows its columns. */
  tri: string
}

const CLE = 'iozycore.preferencesCollection'
/** Renamed when the default changes (lot 508): `vue` was written with any setting, so its large covers were the default, not a choice. */
const CLE_AFFICHAGE = 'disposition'
const ANCIENS_CHOIX = ['compact', 'lignes']

const DEFAUT: PreferencesCollection = { filtre: 'tout', affichage: 'etageres', tri: 'titre' }

const FILTRES: FiltreCollection[] = ['tout', 'completer', 'suivies', 'envies']
const AFFICHAGES: AffichageCollection[] = ['etageres', 'jaquettes', 'compact', 'lignes']

/** Validates field by field rather than as a block: a setting added later
 *  must not make the others fall back to their default. */
function lire(): PreferencesCollection {
  try {
    const brut = JSON.parse(localStorage.getItem(CLE) ?? 'null') as (Partial<PreferencesCollection> & { [CLE_AFFICHAGE]?: string; vue?: string }) | null
    if (!brut || typeof brut !== 'object') return DEFAUT
    const vue = brut[CLE_AFFICHAGE] ?? [brut.vue ?? brut.affichage].find((v) => v && ANCIENS_CHOIX.includes(v))
    return {
      filtre: FILTRES.includes(brut.filtre as FiltreCollection) ? (brut.filtre as FiltreCollection) : DEFAUT.filtre,
      affichage: AFFICHAGES.includes(vue as AffichageCollection) ? (vue as AffichageCollection) : DEFAUT.affichage,
      tri: typeof brut.tri === 'string' ? brut.tri : DEFAUT.tri,
    }
  } catch {
    return DEFAUT
  }
}

function ecrire({ affichage, ...autres }: PreferencesCollection): void {
  try {
    localStorage.setItem(CLE, JSON.stringify({ ...autres, [CLE_AFFICHAGE]: affichage }))
  } catch {
    // Private browsing, storage refused: the page stays usable, it simply
    // forgets the choice at the next opening.
  }
  window.dispatchEvent(new CustomEvent(CLE))
}

/**
 * The preferences, and the means to change them. Two screens share them (Ma
 * collection and the view of a category): they read the same setting and
 * follow each other, instead of each starting from its own default.
 */
export function usePreferencesCollection(): PreferencesCollection & {
  definir: (partielles: Partial<PreferencesCollection>) => void
} {
  const [preferences, setPreferences] = useState(lire)

  useEffect(() => {
    const auChangement = () => setPreferences(lire())
    window.addEventListener(CLE, auChangement)
    window.addEventListener('storage', auChangement)
    return () => {
      window.removeEventListener(CLE, auChangement)
      window.removeEventListener('storage', auChangement)
    }
  }, [])

  return {
    ...preferences,
    definir: (partielles) => ecrire({ ...lire(), ...partielles }),
  }
}

/** Changes the preferences outside a component (the heart of the headers, which
 *  leads to Ma collection filtered by Envies). */
export function definirPreferencesCollection(partielles: Partial<PreferencesCollection>): void {
  ecrire({ ...lire(), ...partielles })
}
