import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import {
  confirmEmail,
  creerCompte,
  deleteAccount,
  entrerEnVisite,
  lireCompte,
  lireEtatAuth,
  resetPassword,
  seConnecter,
  seDeconnecter,
  type Compte,
} from '@/common/api/auth'
import { ApiError, EVENEMENT_SESSION_PERDUE, declarerVisiteEnCours } from '@/common/api/client'
import { retournerApresConnexion } from '@/common/lib/retourApresConnexion'
import { rememberBrowser } from '@/common/lib/knownBrowser'
import { clearPocketCopy } from '@/common/lib/pocketCopy'
import { useToast } from '@/common/lib/toast'
import { queryKeys } from '@/common/lib/queryKeys'

/** Entering answers without the preferences of the account: read them at once, the first screen depends on them. */
async function withPreferences(entered: Compte): Promise<Compte> {
  try {
    return (await lireCompte()) ?? entered
  } catch {
    return entered
  }
}

/**
 * SINGLE SOURCE of "who is signed in".
 *
 * <h2>A 401 is not an error, it is an answer</h2>
 * `/auth/me` answers 401 when nobody is signed in: this is the NORMAL case at
 * the first load. Treating it as a failure would show a red banner to someone
 * who simply has not opened their session yet - and TanStack Query would
 * retry three times before admitting it.
 *
 * <h2>A visit is a session like any other</h2>
 * Entering without an account does not follow a separate path: it is the same
 * question ("who is there?"), the same answer (`/auth/me`), the same cache.
 * What changes fits in a flag - `estInvite` - and in the fact that the HTTP
 * client then refuses any write (see api/client). On the server side, the
 * session names no owner: it therefore only sees the catalog.
 *
 * <h2>A session can drop at any time</h2>
 * Server restarted, session expired, sign-out from another tab: the 401 then
 * falls on any call, not on this one. The HTTP client announces it (see
 * api/client), and this hook just listens - this is what puts the sign-in
 * screen back in place without any screen having to deal with it.
 */
export function useAuth() {
  const queryClient = useQueryClient()
  const toast = useToast()

  const compte = useQuery<Compte | null>({
    queryKey: queryKeys.auth.compte,
    queryFn: async () => {
      try {
        const avant = queryClient.getQueryData<Compte | null>(queryKeys.auth.compte)
        const lu = await lireCompte()
        if (avant !== undefined && avant?.id !== lu.id) {
          // Someone else signed in from another tab: what this one kept is not theirs.
          clearPocketCopy()
          // The ideas are keyed by account, and asked again here they would be kept under the first one.
          const kept: unknown[] = [queryKeys.auth.compte[0], queryKeys.home.recommendations[0]]
          void queryClient.resetQueries({ predicate: (query) => !kept.includes(query.queryKey[0]) })
        }
        return lu
      } catch (cause) {
        if (cause instanceof ApiError && cause.status === 401) return null
        throw cause
      }
    },
    // A session cannot be invented: no point in retrying a refusal.
    retry: false,
  })

  const etat = useQuery({
    queryKey: queryKeys.auth.etat,
    queryFn: lireEtatAuth,
    // Only used by the sign-in screen, and only changes at the creation of
    // the first account: asking again at each return to the tab would
    // teach nothing.
    staleTime: Infinity,
    enabled: compte.data === null,
  })

  useEffect(() => {
    const auSignal = () => queryClient.setQueryData(queryKeys.auth.compte, null)
    window.addEventListener(EVENEMENT_SESSION_PERDUE, auSignal)
    return () => window.removeEventListener(EVENEMENT_SESSION_PERDUE, auSignal)
  }, [queryClient])

  // The HTTP client is not a component: it is here, where we know who is
  // signed in, that we tell it - once, rather than at each call.
  const estInvite = compte.data?.invite ?? false
  useEffect(() => {
    declarerVisiteEnCours(estInvite)
  }, [estInvite])

  const isMember = !!compte.data && !estInvite
  useEffect(() => {
    if (isMember) rememberBrowser()
  }, [isMember])

  /** After an account change, nothing in the cache concerns it anymore. */
  function repartirDeZero(nouveau: Compte | null) {
    // The pocket copy belongs to the account that left: never show it to the next one.
    clearPocketCopy()
    queryClient.setQueryData(queryKeys.auth.compte, nouveau)
    queryClient.clear()
    queryClient.setQueryData(queryKeys.auth.compte, nouveau)
    // Before the next render: signing in from a visit may write at once (the link of a friend).
    declarerVisiteEnCours(nouveau?.invite ?? false)
    // Opened from another app of the site (IozyTest): back to it, signed in.
    if (nouveau) retournerApresConnexion()
  }

  const connexion = useMutation({
    mutationFn: ({ email, motDePasse }: { email: string; motDePasse: string }) => seConnecter(email, motDePasse).then(withPreferences),
    onSuccess: repartirDeZero,
  })

  const creation = useMutation({
    mutationFn: async (...asked: Parameters<typeof creerCompte>) => {
      const created = await creerCompte(...asked)
      return created && withPreferences(created)
    },
    // Null: a link was sent, and nobody is signed in yet.
    onSuccess: (compte) => compte && repartirDeZero(compte),
  })

  const confirmation = useMutation({
    mutationFn: (token: string) => confirmEmail(token).then(withPreferences),
    onSuccess: repartirDeZero,
  })

  const reset = useMutation({
    mutationFn: (...asked: Parameters<typeof resetPassword>) => resetPassword(...asked).then(withPreferences),
    onSuccess: repartirDeZero,
  })

  const visite = useMutation({
    mutationFn: entrerEnVisite,
    onSuccess: repartirDeZero,
  })

  const deconnexion = useMutation({
    mutationFn: seDeconnecter,
    // Even in case of a network failure: what the user wanted was to get out.
    onSettled: () => repartirDeZero(null),
    // The cookie is still there: on a shared device, the person must know.
    onError: (cause) => {
      if (cause instanceof ApiError && cause.status === 401) return
      toast('Le serveur n’a pas répondu : ta session est peut-être encore ouverte ici.', {
        label: 'Réessayer',
        onAction: () => seDeconnecter(),
      })
    },
  })

  const deletion = useMutation({
    mutationFn: (password: string) => deleteAccount(password),
    onSuccess: () => repartirDeZero(null),
  })

  return {
    compte: compte.data ?? null,
    /** As long as the question has no answer, we show neither the app nor the sign-in. */
    enCoursDeVerification: compte.isLoading,
    /**
     * The question got no answer (server down, 502): this is NOT "nobody is
     * signed in". Showing the sign-in form would ask a person with a valid
     * session to sign in again, with no reason given. Only set while no
     * account is known: a failed refresh keeps the account already read.
     */
    verificationError: compte.data === undefined && compte.isError ? compte.error : null,
    /** Asks `/auth/me` again, after a failure. */
    retryVerification: () => compte.refetch(),
    retryingVerification: compte.isFetching,
    /** The door does not know yet what to offer; a first failure is enough to stop waiting. */
    doorPending: compte.isLoading || (etat.isLoading && etat.failureCount === 0),
    aucunCompteSurLInstance: etat.data?.aucunCompte ?? false,
    creationOuverte: etat.data?.creationOuverte ?? false,
    openSignup: etat.data?.openSignup ?? false,
    /** The catalog is browsed without an account: nothing is written, and nothing personal is read. */
    estInvite,
    connexion,
    creation,
    confirmation,
    reset,
    visite,
    deconnexion,
    deletion,
  }
}
