import { useQuery } from '@tanstack/react-query'
import { useParams } from 'react-router-dom'
import { useAuth } from '@/common/hooks/useAuth'
import { BoutonAmi } from './BoutonAmi'
import { getPublicProfile, publicAvatarAddress } from '@/common/api/share'
import { queryKeys } from '@/common/lib/queryKeys'
import { ApiError } from '@/common/api/client'
import { Squelette } from '@/common/components/Squelette'
import { FondPleinCadre, PleinCadreProvider } from '@/common/components/pleinCadre/PleinCadre'
import { usePleinCadre } from '@/common/components/pleinCadre/usePleinCadre'
import { EspacePartage } from '@/common/components/EspacePartage'
import { jaquetteDeFond } from '@/common/lib/espacePartage'

/**
 * The public page of an account, at /u/pseudo, seen by someone who has no
 * account. Someone signed in reads the same content inside the app: see
 * {@link MemberProfile}.
 *
 * **Strictly read-only.** Deliberately outside the private AppShell: no
 * private navigation, no avatar, no deep link to the application. What the
 * page receives is already filtered by the server.
 *
 * <h2>Plein cadre</h2>
 * The first cover shown, blurred, lends its colors to the page.
 *
 * <h2>When there is nothing to show</h2>
 * Unknown pseudo, closed page or empty page: the server answers 404 for all
 * three, and the page says the same neutral sentence. The old secret links
 * (/public/share/token, removed on 2026-12-11) land here too and say they no
 * longer work, without asking the server.
 */
export function SharedSpacePage() {
  return (
    <PleinCadreProvider>
      <FondPleinCadre />
      <div className="relative mx-auto min-h-screen w-[min(100%-2rem,var(--largeur-page))] py-8 sm:w-[min(100%-4rem,var(--largeur-page))]">
        <MemberProfile />
      </div>
    </PleinCadreProvider>
  )
}

/** The page itself: the shell of the app, or the bare page above, gives the frame and the backdrop. */
export function MemberProfile() {
  const { pseudo } = useParams<{ pseudo?: string }>()
  // A signed-in visitor opens the page of a work from its cover; the catalog is shared, the page shows their own data.
  const { compte } = useAuth()
  const profil = useQuery({
    queryKey: queryKeys.publicProfile(pseudo ?? ''),
    queryFn: () => getPublicProfile(pseudo!),
    enabled: !!pseudo,
    retry: false,
  })
  const data = profil.data
  const otherMember = !!compte && !compte.invite && compte.pseudo.toLowerCase() !== pseudo?.toLowerCase()
  usePleinCadre(jaquetteDeFond(data))

  const statut = profil.error instanceof ApiError ? profil.error.status : null
  const message = !pseudo
    ? "Ce lien n'existe plus."
    : profil.isError
      ? statut === 404
        ? "Ce profil n'existe pas ou n'est pas public."
        : 'Impossible de charger cette page pour le moment.'
      : null
  return (
    <div className="flex min-w-0 flex-col gap-5">
      {pseudo && profil.isLoading && (
        <>
          <h1 className="font-display text-4xl font-bold [overflow-wrap:anywhere] text-textPrimary">{pseudo}</h1>
          <Squelette lignes={3} />
        </>
      )}
      {message && (
        // A neutral title: naming the pseudo on a closed page would confirm the account exists.
        <div className="iozy-verre iozy-verre--fort flex flex-col gap-2 rounded-2xl p-6">
          <h1 className="font-display text-4xl font-bold text-textPrimary">Profil</h1>
          <p className="text-textDim">{message}</p>
          {pseudo && statut === 404 && otherMember && <BoutonAmi pseudo={pseudo} siLie />}
        </div>
      )}
      {data && pseudo && (
        <EspacePartage
          pseudo={pseudo}
          data={data}
          avatar={publicAvatarAddress(pseudo, data.avatarVersion)}
          lienFiche={!!compte}
          actions={otherMember ? <BoutonAmi pseudo={pseudo} /> : undefined}
        />
      )}
    </div>
  )
}
