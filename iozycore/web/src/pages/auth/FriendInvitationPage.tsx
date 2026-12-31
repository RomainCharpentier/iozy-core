import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { UserPlus } from 'lucide-react'
import { ApiError } from '@/common/api/client'
import { readFriendInvitation, type FriendInvitation } from '@/common/api/auth'
import { acceptFriendInvitation } from '@/common/api/friends'
import { CLASSE_CARTE } from '@/common/components/Carte'
import { ErrorBanner } from '@/common/components/ErrorBanner'
import { Brand } from '@/common/components/layout/Brand'
import { Squelette } from '@/common/components/Squelette'
import { useAuth } from '@/common/hooks/useAuth'
import { queryKeys } from '@/common/lib/queryKeys'
import { useToast } from '@/common/lib/toast'
import { AuthPage } from './AuthPage'
import { InvitedBy } from './InvitedBy'

/**
 * Where the link of a friend leads (lot 534). With an account, one click. Without,
 * the door: a new account is a friend as soon as it is created (the server does
 * it), signing in is the yes of an account that exists. The secret is after `#`,
 * as in ResetPasswordPage.
 */
export function FriendInvitationPage() {
  const { compte, enCoursDeVerification } = useAuth()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const toast = useToast()
  const token = window.location.hash.slice(1)
  // Fixed once known: entering changes the account and empties the cache while the door is still at work.
  const [opened, setOpened] = useState<{ from: FriendInvitation; member: boolean } | null>(null)
  const invitation = useQuery({
    queryKey: queryKeys.friendInvitation(token),
    queryFn: () => readFriendInvitation(token),
    retry: false,
    enabled: !opened,
  })
  if (!opened && invitation.data && !enCoursDeVerification) setOpened({ from: invitation.data, member: !!compte && !compte.invite })

  // `replace`: the used link leaves the history.
  const enter = () => navigate('/', { replace: true })
  const accept = useMutation({
    mutationFn: () => acceptFriendInvitation(token),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.friends })
      void queryClient.invalidateQueries({ queryKey: queryKeys.mySpace })
      toast(`${opened!.from.pseudo} et toi êtes amis`)
      enter()
    },
  })

  if (opened && !opened.member && accept.isIdle) {
    return (
      <AuthPage
        invitation={opened.from.canCreateAccount ? token : undefined}
        invitedBy={opened.from}
        onEntered={(way) => (way === 'visit' || (way === 'created' && opened.from.canCreateAccount) ? enter() : accept.mutate())}
      />
    )
  }
  const failure = invitation.error ?? accept.error
  return (
    <>
      <header className="iozy-barre">
        <Brand compact />
      </header>
      <main className="relative mx-auto flex min-h-[calc(100dvh-3.5rem)] w-full max-w-md flex-col lg:max-w-3xl justify-center gap-8 px-4 py-10">
        {/* The glow of the door (see AuthPage). */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[420px] bg-[radial-gradient(70%_60%_at_50%_0%,var(--color-accentTint),transparent_70%)]" />
        {opened && <InvitedBy {...opened.from} me={compte} />}
        {failure ? (
          <div className={`flex flex-col gap-4 ${CLASSE_CARTE}`}>
            <div role="alert">
              {/* The server says nothing of what it does not find. */}
              <ErrorBanner message={failure instanceof ApiError && failure.status === 404 ? 'Ce lien n’est plus valable : demandes-en un autre.' : failure.message} />
            </div>
            <Link to="/" replace className="btn-secondaire">
              Accueil
            </Link>
          </div>
        ) : opened ? (
          <button type="button" disabled={accept.isPending} onClick={() => accept.mutate()} className="btn-primaire min-h-13 self-center px-7 text-base">
            <UserPlus size={18} aria-hidden="true" />
            {accept.isPending ? 'Un instant…' : 'Devenir amis'}
          </button>
        ) : (
          <Squelette lignes={3} />
        )}
      </main>
    </>
  )
}
