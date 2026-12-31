/**
 * The IozyCore service worker — the shell of the app, never its data.
 *
 * ## What it does, and above all what it does not do
 * It caches what IS the application: the document, the scripts, the styles,
 * the fonts, the icons. It **never** touches `/api` - neither to read nor to
 * write. A collection served from a cache would be a stale collection passed
 * off as the real one, and the rest of the app is built entirely on the
 * opposite: never show a number we do not believe. A stopped backend must
 * therefore keep producing the plain error that `api/client.ts` already
 * translates into French.
 *
 * Its purpose is not offline use: it is **installation**. Without a service
 * worker handling `fetch`, a browser does not offer to install the app on the
 * home screen - and a collection app that cannot be opened with one thumb at
 * a flea market misses most of its use.
 *
 * ## Two strategies, depending on what the URL promises
 * The files in `/assets/` carry a hash in their name: their content will
 * NEVER change, so cache first, unconditionally. Everything else - the
 * document, the manifest, the icons - keeps network first, with the cache as
 * a safety net: this is why a deployment is visible on the next visit, and
 * not on the second one.
 *
 * ## Tested
 * `strategiePour()` is a pure function, exported on `self` so that
 * `src/sw.test.ts` can exercise it: this is where the decisions live, and a
 * sorting mistake there would silently serve old data.
 */

const VERSION = 'iozycore-v1'

// The path the app is served under ('/' on the site): the one of this script.
// Everything of the app shell is read relative to it; /api stays at the root.
const BASE = new URL('./', self.location.href).pathname

/** What never goes through this service worker, whatever happens. */
function horsPerimetre(url, methode) {
  if (methode !== 'GET') return true
  if (url.origin !== self.location.origin) return true
  // The user's data: read from the network, or not at all.
  if (url.pathname === '/api' || url.pathname.startsWith('/api/')) return true
  return false
}

/**
 * @returns {'ignorer'|'cache-dabord'|'reseau-dabord'}
 */
function strategiePour(url, methode = 'GET') {
  if (horsPerimetre(url, methode)) return 'ignorer'
  // Name hashed by the build: the content is immutable, the cache is trusted.
  if (url.pathname.startsWith(BASE + 'assets/')) return 'cache-dabord'
  return 'reseau-dabord'
}

self.strategiePour = strategiePour

/** The hashed files a document loads: without them, the document alone is a blank page. */
function fichiersDuDocument(html) {
  return [...html.matchAll(/(?:src|href)="([^"]+)"/g)].map(([, adresse]) => adresse).filter((adresse) => adresse.startsWith(BASE + 'assets/'))
}

self.fichiersDuDocument = fichiersDuDocument

async function cacheDabord(requete) {
  const cache = await caches.open(VERSION)
  const enCache = await cache.match(requete)
  if (enCache) return enCache
  const reponse = await fetch(requete)
  if (reponse.ok) cache.put(requete, reponse.clone())
  return reponse
}

async function reseauDabord(requete) {
  const cache = await caches.open(VERSION)
  try {
    const reponse = await fetch(requete)
    // Same shell whatever the query, and a share writes its text there: never kept.
    const pageAvecParametres = requete.mode === 'navigate' && new URL(requete.url).search !== ''
    if (reponse.ok && !pageAvecParametres) cache.put(requete, reponse.clone())
    return reponse
  } catch (panne) {
    const enCache = await cache.match(requete)
    if (enCache) return enCache
    // A navigation with no network and no exact cache entry: the home
    // document acts as the shell, and the router takes over on the client.
    if (requete.mode === 'navigate') {
      const accueil = await cache.match(BASE)
      if (accueil) return accueil
    }
    throw panne
  }
}

self.addEventListener('install', (evenement) => {
  // The minimal shell, so that the app opens offline after one visit: the page
  // of that visit loaded its files before this worker. The rest is cached as it is used.
  evenement.waitUntil(
    caches
      .open(VERSION)
      .then(async (cache) => {
        await cache.addAll([BASE, BASE + 'manifest.webmanifest'])
        const accueil = await cache.match(BASE)
        await cache.addAll(fichiersDuDocument(await accueil.text()))
      })
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (evenement) => {
  // The caches of previous versions are useless: keeping them would grow the
  // phone storage without ever serving anything again. Only ours: the covers of
  // the shop list (see keptCovers.ts) and the other apps of the site stay.
  evenement.waitUntil(
    caches
      .keys()
      .then((noms) => Promise.all(noms.filter((nom) => nom.startsWith('iozycore-v') && nom !== VERSION).map((nom) => caches.delete(nom))))
      .then(() => self.clients.claim()),
  )
})

// ------------------------------------------------ The release reminder

/** What the notification says when the session is closed or the server is away: a push must show something. */
const REMINDER_WITHOUT_NEWS = { title: 'IozyCore', body: 'Une sortie aujourd’hui', path: '/to-buy?vue=frise' }

/** The push itself is empty: the words come from the session of this browser, never through the push service. */
async function readReminder() {
  try {
    const answer = await fetch('/api/reminders/today')
    return answer.status === 200 ? await answer.json() : REMINDER_WITHOUT_NEWS
  } catch {
    return REMINDER_WITHOUT_NEWS
  }
}

self.addEventListener('push', (event) => {
  event.waitUntil(
    readReminder().then(({ title, body, path }) =>
      self.registration.showNotification(title, { body, icon: BASE + 'icon-192.png', tag: 'release', data: { path } }),
    ),
  )
})

/** An open tab goes to the page, else a new one opens. Never a tab of the blindtest: a game would be lost. */
async function openReminder(path) {
  const address = new URL(path.replace(/^\//, BASE), self.location.origin).href
  const tab = (await self.clients.matchAll({ type: 'window' })).find(({ url }) => !new URL(url).pathname.startsWith('/test/'))
  if (!tab) return self.clients.openWindow(address)
  await tab.focus()
  return tab.navigate(address)
}

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  event.waitUntil(openReminder(event.notification.data.path))
})

self.addEventListener('fetch', (evenement) => {
  const requete = evenement.request
  const strategie = strategiePour(new URL(requete.url), requete.method)
  if (strategie === 'ignorer') return
  evenement.respondWith(strategie === 'cache-dabord' ? cacheDabord(requete) : reseauDabord(requete))
})
