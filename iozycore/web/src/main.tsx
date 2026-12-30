import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { QueryClientProvider } from '@tanstack/react-query'

// The fonts of the charter, self-hosted. The weights to load are listed in
// charte/tokens.json (fonts.packages); the families reach the CSS
// through the charter's --iozy-font-* variables (see index.css).
import '@fontsource/space-grotesk/500.css'
import '@fontsource/space-grotesk/700.css'
import '@fontsource/inter/400.css'
import '@fontsource/inter/500.css'
import '@fontsource/inter/600.css'
import '@fontsource/inter/700.css'
import './index.css'
import { applyStoredTheme } from '@/common/lib/theme'
import { appliquerMouvement } from '@/common/lib/motion'
import { createQueryClient } from '@/common/lib/queryClient'

import App from '@/app/App'
import { PageTransitions } from '@/app/PageTransitions'
import { ErrorBoundary } from '@/common/components/ErrorBoundary'
import { ToastProvider } from '@/common/components/Toast'

// Before the first React render - avoids a flash default theme then
// stored theme (see lib/theme.ts).
applyStoredTheme()
appliquerMouvement()

// Fresh for 30 s and never paused offline: see lib/queryClient.ts.
const queryClient = createQueryClient()

// The service worker is NOT used to work offline (it only caches the shell
// of the app, never /api - see public/sw.js): it is used so that the browser
// offers to install IozyCore on the home screen, which it refuses without a
// `fetch` handler. Only in the prod build: in development, an app shell
// cache would get in the way of hot reload, and the dev server does not
// serve `/sw.js` from `public/` with the same URLs as in production anyway.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    // A registration failure (HTTP without TLS, storage refused, private
    // browsing) must not prevent the app from starting: it works
    // exactly the same without it, it just does not get installed.
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {})
    // The app lived at the root, then under /core/ (until 2026-12-12). The
    // worker left at the other address can no longer update itself, yet it
    // still answers there. Let it go.
    const oldScopes = ['/', '/core/'].filter((scope) => scope !== import.meta.env.BASE_URL)
    navigator.serviceWorker
      .getRegistrations()
      .then((registrations) => {
        for (const registration of registrations) {
          if (oldScopes.some((scope) => registration.scope === `${window.location.origin}${scope}`)) {
            registration.unregister()
          }
        }
      })
      .catch(() => {})
  })
}

// An address from when the app lived under /core/ (a bookmark, a share link,
// the installed app): nginx serves the shell there, the prefix goes here.
const { pathname, search, hash } = window.location
if (import.meta.env.BASE_URL === '/' && /^\/core(\/|$)/.test(pathname)) {
  window.history.replaceState(null, '', (pathname.slice('/core'.length) || '/') + search + hash)
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '') || '/'}>
        <ToastProvider>
          <ErrorBoundary>
            <PageTransitions>
              <App />
            </PageTransitions>
          </ErrorBoundary>
        </ToastProvider>
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
)
