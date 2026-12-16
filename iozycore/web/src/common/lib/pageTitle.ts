import { matchPath } from 'react-router-dom'

const BASE = 'IozyCore'

/**
 * One fixed name per page. The tab reads "IozyCore · Statistiques", never a
 * figure or the name of a work: a title that changes with the data cannot be
 * found again in the history, a bookmark or a pinned tab.
 *
 * <p>First match wins. A pattern ending in `/*` covers the page and its
 * sub-pages. Pages that only redirect (`/share`, `/recap`...) need no row:
 * the title follows the address they end up on.
 */
const PAGES: Array<[pattern: string, name: string]> = [
  ['/', 'Accueil'],
  ['/friends', 'Chez tes amis'],
  ['/year/*', 'Ton année'],
  ['/collection/*', 'Ma collection'],
  ['/add', 'Ajouter'],
  ['/entity/*', 'Fiche'],
  ['/apercu', 'Aperçu'],
  ['/tier-lists/*', 'Classements'],
  ['/to-buy/*', 'Mes manques'],
  ['/purchase-analysis/*', 'Analyse d’achat'],
  ['/public/share/*', 'Espace partagé'],
  ['/u/:pseudo', 'Profil'],
  ['/profile/*', 'Profil'],
  ['/settings', 'Réglages'],
  ['/import-bgg', 'Import BoardGameGeek'],
  ['/administration/comptes', 'Comptes'],
  ['/administration/tags', 'Tags'],
  ['/administration', 'Administration'],
  ['/scan', 'Scanner'],
  ['/import-photo', 'Import par photo'],
  ['/stats', 'Statistiques'],
  ['/editions', 'Éditions'],
  ['/types/*', 'Types de collection'],
]

/**
 * The title of the tab. `connecte` is false while the sign-in screen stands
 * in for the page, which happens WITHOUT the address changing.
 */
export function pageTitle(pathname: string, connecte: boolean): string {
  const publique = matchPath('/public/share/*', pathname) !== null || matchPath('/u/:pseudo', pathname) !== null
  if (matchPath('/reset-password', pathname)) return `${BASE} · Nouveau mot de passe`
  if (!connecte && !publique) return `${BASE} · Connexion`
  const page = PAGES.find(([pattern]) => matchPath(pattern, pathname) !== null)
  return `${BASE} · ${page ? page[1] : 'Page introuvable'}`
}
