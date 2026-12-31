import { Link, useNavigate } from 'react-router-dom'
import { CLASSE_CARTE } from '@/common/components/Carte'
import { ErrorBanner } from '@/common/components/ErrorBanner'
import { Brand } from '@/common/components/layout/Brand'
import { useAuth } from '@/common/hooks/useAuth'

/**
 * Where the link of the sign-up e-mail leads. Its secret is after `#`, as in
 * ResetPasswordPage. A button, not a call at once: some mail tools open the
 * links of a message by themselves, and the link works only once.
 */
export function ConfirmEmailPage() {
  const { confirmation } = useAuth()
  const navigate = useNavigate()

  return (
    <>
      <header className="iozy-barre">
        <Brand compact />
      </header>
      <main className="mx-auto flex min-h-[calc(100dvh-3.5rem)] w-full max-w-md flex-col justify-center px-4 py-10">
        <div className={`flex flex-col gap-4 ${CLASSE_CARTE}`}>
          <h1 className="font-display text-section font-bold tracking-[-0.02em] text-textPrimary">Confirme ton adresse</h1>
          <button
            type="button"
            disabled={confirmation.isPending}
            // `replace`: the used link leaves the history.
            onClick={() => confirmation.mutate(window.location.hash.slice(1), { onSuccess: () => navigate('/', { replace: true }) })}
            className="btn-primaire"
          >
            {confirmation.isPending ? 'Un instant…' : 'Confirmer et entrer'}
          </button>
          {confirmation.isError && (
            <>
              <div role="alert">
                <ErrorBanner message={confirmation.error.message} />
              </div>
              <Link to="/" replace className="btn-secondaire">
                Retour à la connexion
              </Link>
            </>
          )}
        </div>
      </main>
    </>
  )
}
