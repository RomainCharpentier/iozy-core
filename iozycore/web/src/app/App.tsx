import { Suspense, lazy, useEffect, useState, type ComponentType, type ReactNode } from 'react'
import { Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom'
import { PageIntrouvable } from '@/pages/not-found/PageIntrouvable'
import { AppShell } from '@/common/components/layout/AppShell'
import { HomePage } from '@/pages/home/HomePage'
import { AuthPage } from '@/pages/auth/AuthPage'
import { ConfirmEmailPage } from '@/pages/auth/ConfirmEmailPage'
import { FriendInvitationPage } from '@/pages/auth/FriendInvitationPage'
import { InvitationPage } from '@/pages/auth/InvitationPage'
import { ResetPasswordPage } from '@/pages/auth/ResetPasswordPage'
import { ErrorBanner } from '@/common/components/ErrorBanner'
import { ErrorBoundary } from '@/common/components/ErrorBoundary'
import { useAuth } from '@/common/hooks/useAuth'
import { useOnline } from '@/common/hooks/useOnline'
import { estReserveeAuxComptes } from '@/common/lib/accesInvite'
import { useDocumentTitleFromHeading } from '@/common/hooks/useDocumentTitle'
import { useScrollToTopOnNavigation } from '@/common/hooks/useScrollToTop'
import { definirPreferencesCollection } from '@/common/lib/preferencesCollection'
import { readPocketCopy } from '@/common/lib/pocketCopy'
import { CoversThroughServer } from '@/common/lib/coverAddress'
import { OfflinePocket } from '@/pages/offline/OfflinePocket'

/**
 * `/wishlist` led to a screen that no longer exists: wishes are now a
 * VIEW of My collection (product study of 2026-08-27, section 5). The filter is
 * set on the way, otherwise the redirect would land on "All" someone who
 * was asking for their wishes.
 *
 * <p>`replace`: going back must return to where the user came from, not to a
 * URL that would redirect at once (same rule as the preview, Batch 36).
 */
/** The general ranking became the Classement view of Collection (A-26). */
function RedirectionClassement() {
  const { entityTypeId } = useParams<{ entityTypeId: string }>()
  return <Navigate to={`/collection?vue=classement&categorie=${entityTypeId}`} replace />
}

/** The page of a category until lot 514: My collection, with this category chosen and the same filters. */
function RedirectionCategorie() {
  const { entityTypeId } = useParams<{ entityTypeId: string }>()
  const parametres = new URLSearchParams(useLocation().search)
  parametres.set('categorie', entityTypeId!)
  return <Navigate to={`/collection?${parametres}`} replace />
}

function RedirectionEnvies() {
  definirPreferencesCollection({ filtre: 'envies' })
  return <Navigate to="/collection" replace />
}

/**
 * Loads a page on demand, from a NAMED export.
 *
 * `React.lazy` expects a module whose export is `default`; all the pages
 * of this repository export their component by name, which reads much better at
 * the import. This small adapter avoids changing twenty-six files
 * to satisfy an API constraint.
 */
function page<M extends Record<string, unknown>, K extends keyof M>(
  charger: () => Promise<M>,
  nom: K,
) {
  let loaded: ComponentType | null = null
  const load = () => charger().then((m) => (loaded = m[nom] as ComponentType))
  const Late = lazy(() => load().then((component) => ({ default: component })))
  // Already here: drawn at once. `lazy` would show the empty box first, and
  // React then keeps it 300 ms on purpose.
  function Page() {
    const [Shown] = useState(() => loaded ?? Late)
    return <Shown />
  }
  return Object.assign(Page, { load })
}

// Loaded on demand. Only HomePage stays in the initial bundle: it is the
// home page, and loading it later would only add a wait
// where there is nothing to save.
const FriendsPage = page(() => import('@/pages/home/FriendsPage'), 'FriendsPage')
const YearPage = page(() => import('@/pages/home/YearPage'), 'YearPage')
const ShelfPage = page(() => import('@/pages/collection/ShelfPage'), 'ShelfPage')
const SearchPage = page(() => import('@/pages/add/SearchPage'), 'SearchPage')
const EntityDetailPage = page(() => import('@/pages/entity/EntityDetailPage'), 'EntityDetailPage')
const ApercuOeuvrePage = page(() => import('@/pages/entity/apercu/ApercuOeuvrePage'), 'ApercuOeuvrePage')
const CustomTierBoardPage = page(() => import('@/pages/tier-lists/board/CustomTierBoardPage'), 'CustomTierBoardPage')
const PurchaseAnalysisPage = page(() => import('@/pages/purchase-analysis/PurchaseAnalysisPage'), 'PurchaseAnalysisPage')
const PurchaseAnalysisPanel = page(() => import('@/pages/purchase-analysis/PurchaseAnalysisPage'), 'PurchaseAnalysisPanel')
const ToBuyPage = page(() => import('@/pages/to-buy/ToBuyPage'), 'ToBuyPage')
const AnalysisHistoryPage = page(() => import('@/pages/purchase-analysis/history/AnalysisHistoryPage'), 'AnalysisHistoryPage')
const AnalysisHistoryDetailPage = page(
  () => import('@/pages/purchase-analysis/history/AnalysisHistoryDetailPage'), 'AnalysisHistoryDetailPage')
const ProfilePage = page(() => import('@/pages/profile/ProfilePage'), 'ProfilePage')
const SettingsPage = page(() => import('@/pages/settings/SettingsPage'), 'SettingsPage')
const ImportBggPage = page(() => import('@/pages/profile/import-bgg/ImportBggPage'), 'ImportBggPage')
const AdministrationPage = page(() => import('@/pages/profile/administration/AdministrationPage'), 'AdministrationPage')
const ComptesPage = page(() => import('@/pages/profile/administration/ComptesPage'), 'ComptesPage')
const ToCheckPage = page(() => import('@/pages/profile/administration/ToCheckPage'), 'ToCheckPage')
const DuplicatesPage = page(() => import('@/pages/profile/administration/DuplicatesPage'), 'DuplicatesPage')
const TagsPage = page(() => import('@/pages/profile/administration/TagsPage'), 'TagsPage')
const ScanPage = page(() => import('@/pages/scan/ScanPage'), 'ScanPage')
const ImportPhotoPage = page(() => import('@/pages/import-photo/ImportPhotoPage'), 'ImportPhotoPage')
const EditionsPage = page(() => import('@/pages/editions/EditionsPage'), 'EditionsPage')
const EntityTypesPage = page(() => import('@/pages/entity-types/EntityTypesPage'), 'EntityTypesPage')
const ImportPage = page(() => import('@/pages/profile/import/ImportPage'), 'ImportPage')
const SharedSpacePage = page(() => import('@/pages/share/SharedSpacePage'), 'SharedSpacePage')
const MemberProfile = page(() => import('@/pages/share/SharedSpacePage'), 'MemberProfile')

/**
 * EntityTypeFormPage takes a prop: `lazy` returns a component, not an
 * element, so the prop is passed normally at the point of use.
 */
const EntityTypeFormPage = lazy(() =>
  import('@/pages/entity-types/form/EntityTypeFormPage').then((m) => ({ default: m.EntityTypeFormPage })),
)

/** The pages one click away, fetched once the first one is quiet. A failure is left to the real visit. */
function loadNextPages(): void {
  for (const next of [ShelfPage, EntityDetailPage, ToBuyPage, SearchPage, ProfilePage, FriendsPage]) next.load().catch(() => {})
}

/**
 * What is shown while a page is arriving.
 *
 * Silent on purpose - no "Chargement...", no animation. On a normal
 * connection a route bundle arrives in a few tens of
 * milliseconds: a word that appears and then disappears at once reads as a
 * flicker, not as information. The reserved height stops the
 * footer from going up and then down again.
 */
function EnAttente() {
  return <div className="min-h-[50vh]" aria-hidden="true" data-en-attente="" />
}

/**
 * The server did not say who is signed in (down, 502): say so, and offer to
 * ask again, rather than a sign-in form that would read as a lost session.
 */
function VerificationFailed({ message, onRetry, retrying }: { message: string; onRetry: () => void; retrying: boolean }) {
  return (
    <main className="mx-auto flex min-h-[50vh] w-full max-w-md flex-col justify-center gap-4 px-4 py-10">
      <h1 className="font-display text-4xl font-bold tracking-[-0.03em] text-textPrimary">
        Iozy<span className="text-accent">Core</span>
      </h1>
      <ErrorBanner message={message} />
      <button
        type="button"
        onClick={onRetry}
        disabled={retrying}
        className="min-h-11 self-start text-sm font-semibold text-accentText disabled:opacity-50"
      >
        {retrying ? 'Nouvelle tentative…' : 'Réessayer'}
      </button>
    </main>
  )
}

/**
 * Nothing of the private application is shown without an account.
 *
 * <h2>Why here, and not in each screen</h2>
 * The server already refuses every call with a 401 - it is the one that protects
 * the data, and only it. But without this gate, the app would still mount its
 * navigation, its headers and its empty screens on top of a pile of refusals:
 * someone who is signed out would see a collection that looks broken instead of
 * a reason. One single place decides, and it decides before the routing.
 *
 * <p>While the question has no answer, we show <b>neither</b> the app
 * <b>nor</b> the sign-in screen: showing "Se connecter" to someone who has
 * a valid session, for the time of one round trip, would make them doubt at every
 * opening.
 */
export function PorteFermee({ children }: { children: ReactNode }) {
  const { compte, enCoursDeVerification, verificationError, retryVerification, retryingVerification } = useAuth()
  const online = useOnline()
  // Asking again empties the error until the answer: the screen of the failure stays meanwhile.
  const [lastFailure, setLastFailure] = useState(verificationError)
  if (verificationError && verificationError !== lastFailure) setLastFailure(verificationError)
  const failure = verificationError ?? (enCoursDeVerification ? lastFailure : null)
  // The app was already open (a phone resumes it without reloading) and the
  // network went: the account is known, every page would only fail. The copy answers.
  if (compte && !online) {
    const copy = readPocketCopy()
    if (copy) {
      return (
        <OfflinePocket
          copy={copy}
          message="Pas de réseau sur cet appareil."
          onRetry={retryVerification}
          retrying={retryingVerification}
        />
      )
    }
  }
  if (enCoursDeVerification && !failure) return <EnAttente />
  if (failure) {
    // No answer, but a copy kept on this device: the check before a purchase still works.
    const copy = readPocketCopy()
    if (copy) {
      return (
        <OfflinePocket
          copy={copy}
          message={failure.message}
          onRetry={retryVerification}
          retrying={retryingVerification}
        />
      )
    }
    return (
      <VerificationFailed
        message={failure.message}
        onRetry={retryVerification}
        retrying={retryingVerification}
      />
    )
  }
  if (!compte) return <AuthPage />
  return <>{children}</>
}

/**
 * A visit without an account does not go into the writing screens.
 *
 * <h2>Why a redirect and not a "forbidden" screen</h2>
 * None of these paths is REACHABLE during a visit: the navigation bars
 * do not offer them (see lib/accesInvite, the same list). The user only
 * gets there from a bookmark, a received link, or a reload where they were
 * before leaving their account - three situations where the user wants to see the
 * collection, not an explanation. They therefore lead to the home page.
 *
 * <p>`replace`: going back must return to where the user came from, not to a URL
 * that would redirect at once (same rule as the Wishes redirect).
 *
 * <p>The fallback destination is the CATALOG, and above all not `/`: "Ma
 * collection" is one of the screens closed to a visitor - it shows only
 * what one owns or wishes for - and sending the visitor there would have looped the
 * redirect on itself.
 *
 * <p>This is NOT what protects: the server refuses every write from a
 * visit session, whatever the route (see SecurityConfig).
 */
function PorteDeVisite({ children }: { children: ReactNode }) {
  const { estInvite } = useAuth()
  const { pathname } = useLocation()
  if (estInvite && estReserveeAuxComptes(pathname)) return <Navigate to="/add" replace />
  return <>{children}</>
}

/** Without an account, the public page /u/:pseudo lives outside AppShell (see
 * SharedSpacePage): whoever opens it must never see the private tab bar nor be
 * able to navigate in it. Signed in, it is a page of the app like the others
 * (owner, 2026-12-29).
 *
 * <p><b>Pages are loaded on demand</b> from this file. Everything
 * used to go in a single 580 KB bundle: someone who opened "Ma
 * collection" downloaded the work detail page, the purchase analysis, the Tier
 * Lists and the administration before seeing their first cover. The two biggest
 * screens - work detail page and purchase analysis - alone weigh more than
 * half of the route code, and neither of them is the home page.
 */
export default function App() {
  // Placed HERE and not in AppShell: the public share page lives outside the
  // shell, and so kept the title of the previous page - "Manga ·
  // IozyCore" on a shared space. App covers both branches.
  const { pathname } = useLocation()
  // The authentication gate replaces the whole screen WITHOUT changing the URL: the
  // title must therefore follow both, otherwise the tab keeps "IozyCore" once
  // the collection is shown.
  const { compte, enCoursDeVerification } = useAuth()
  useDocumentTitleFromHeading(`${pathname}|${compte ? 'connecte' : 'anonyme'}`)
  // Placed here for the same reason: App covers both routing branches,
  // including the public share page that lives outside the shell.
  useScrollToTopOnNavigation(pathname)
  useEffect(() => {
    const timer = window.setTimeout(loadNextPages, 1000)
    return () => window.clearTimeout(timer)
  }, [])

  return (
    <Suspense fallback={<EnAttente />}>
      <Routes>
        <Route
          path="/public/share/:token"
          element={
            <CoversThroughServer.Provider value={false}>
              <SharedSpacePage />
            </CoversThroughServer.Provider>
          }
        />
        {!compte && (
          <Route
            path="/u/:pseudo"
            element={
              enCoursDeVerification ? (
                <EnAttente />
              ) : (
                <CoversThroughServer.Provider value={false}>
                  <SharedSpacePage />
                </CoversThroughServer.Provider>
              )
            }
          />
        )}
        {/* Outside the door: whoever opens it cannot sign in. */}
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/confirm-email" element={<ConfirmEmailPage />} />
        <Route path="/ami" element={<FriendInvitationPage />} />
        {/* Its first address: links already sent still use it. */}
        <Route path="/friend-invitation" element={<FriendInvitationPage />} />
        <Route path="/invitation" element={<InvitationPage />} />
        <Route
          path="/*"
          element={
            <PorteFermee>
            <AppShell>
              {/* The shell mounts its content again at each address: a failure does not follow. */}
              <ErrorBoundary>
              <Suspense fallback={<EnAttente />}>
                <PorteDeVisite>
                <Routes>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/friends" element={<FriendsPage />} />
                  <Route path="/year/:year" element={<YearPage />} />
                  {/* My collection, every work (lot 212). */}
                  <Route path="/collection" element={<ShelfPage />} />
                  <Route path="/add" element={<SearchPage />} />
                  <Route path="/entity/:id" element={<EntityDetailPage />} />
                  {/* The preview of a work that is not owned: the same page,
                      read from the provider, without writing anything to the database. */}
                  <Route path="/apercu" element={<ApercuOeuvrePage />} />
                  <Route path="/tier-lists" element={<Navigate to="/collection?vue=classement" replace />} />
                  <Route path="/tier-lists/general/:entityTypeId" element={<RedirectionClassement />} />
                  <Route path="/tier-lists/:id" element={<CustomTierBoardPage />} />
                  <Route path="/collection/:entityTypeId" element={<RedirectionCategorie />} />
                  <Route path="/to-buy" element={<ToBuyPage />}>
                    <Route path="analyse" element={<PurchaseAnalysisPanel />} />
                  </Route>
                  <Route path="/purchase-analysis" element={<PurchaseAnalysisPage />} />
                  <Route path="/purchase-analysis/history" element={<AnalysisHistoryPage />} />
                  <Route path="/purchase-analysis/history/:id" element={<AnalysisHistoryDetailPage />} />
                  {/* "Partager" left on 2026-12-11: the public page is set on Profil. */}
                  <Route path="/share" element={<Navigate to="/profile" replace />} />
                  <Route path="/profile" element={<ProfilePage />} />
                  <Route path="/u/:pseudo" element={<MemberProfile />} />
                  <Route path="/import-bgg" element={<ImportBggPage />} />
                  <Route path="/administration" element={<AdministrationPage />} />
                  <Route path="/administration/comptes" element={<ComptesPage />} />
                  <Route path="/administration/tags" element={<TagsPage />} />
                  <Route path="/administration/doublons" element={<DuplicatesPage />} />
                  <Route path="/administration/a-verifier" element={<ToCheckPage />} />
                  {/* Sorties became the Frise view of "Mes manques": its address stays. */}
                  <Route path="/releases" element={<Navigate to="/to-buy?vue=frise" replace />} />
                  <Route path="/scan" element={<ScanPage />} />
                  <Route path="/import-photo" element={<ImportPhotoPage />} />
                  {/* The Wishes screen disappeared into My collection (batch C) - but
                      a shared link or a bookmark can still point here:
                      it takes the user to the right place instead of a not found page. */}
                  <Route path="/wishlist" element={<RedirectionEnvies />} />
                  {/* Statistiques unfolds from the figure of Collection (A-26): its address stays. */}
                  <Route path="/stats" element={<Navigate to="/collection?chiffres=1" replace />} />
                  <Route path="/editions" element={<EditionsPage />} />
                  <Route path="/types" element={<EntityTypesPage />} />
                  <Route path="/types/new" element={<EntityTypeFormPage mode="create" />} />
                  <Route path="/types/:id/edit" element={<EntityTypeFormPage mode="edit" />} />
                  {/* Réglages left Profil on 2026-12-11: Profil is the public page. */}
                  <Route path="/settings" element={<SettingsPage />} />
                  <Route path="/settings/import" element={<Navigate to="/profile/import" replace />} />
                  {/* Pages that left with the redesign (lot 222): their content
                      lives on the wall and on À acheter. */}
                  <Route path="/discover" element={<Navigate to="/" replace />} />
                  <Route path="/suggestions" element={<Navigate to="/to-buy" replace />} />
                  <Route path="/recap" element={<Navigate to="/profile" replace />} />
                  <Route path="/profile/import" element={<ImportPage />} />
                  {/* The fallback, last: without it an unknown URL rendered
                      an empty `<main>` with the navigation around it - a screen that
                      looks broken instead of explaining. */}
                  <Route path="*" element={<PageIntrouvable />} />
                </Routes>
                </PorteDeVisite>
              </Suspense>
              </ErrorBoundary>
            </AppShell>
            </PorteFermee>
          }
        />
      </Routes>
    </Suspense>
  )
}
