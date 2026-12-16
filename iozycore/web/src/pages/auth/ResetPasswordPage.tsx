import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { CLASSE_CARTE } from '@/common/components/Carte'
import { ErrorBanner } from '@/common/components/ErrorBanner'
import { Brand } from '@/common/components/layout/Brand'
import { useAuth } from '@/common/hooks/useAuth'

/**
 * Where the link given by an administrator leads: one field, then signed in.
 * The secret is in the part of the address after `#`, which a browser never
 * sends: it stays out of the logs of the server and of the proxies.
 */
export function ResetPasswordPage() {
  const { reset } = useAuth()
  const navigate = useNavigate()
  const [password, setPassword] = useState('')

  function send(event: FormEvent) {
    event.preventDefault()
    reset.mutate(
      { token: window.location.hash.slice(1), password },
      // `replace`: the used link leaves the history.
      { onSuccess: () => navigate('/', { replace: true }) },
    )
  }

  return (
    <>
      <header className="iozy-barre">
        <Brand compact />
      </header>
      <main className="mx-auto flex min-h-[calc(100dvh-3.5rem)] w-full max-w-md flex-col justify-center px-4 py-10">
        <form onSubmit={send} className={`flex flex-col gap-3 ${CLASSE_CARTE}`}>
          <h1 className="font-display text-section font-bold tracking-[-0.02em] text-textPrimary">Nouveau mot de passe</h1>
          <div className="flex flex-col gap-1.5">
            <label className="flex flex-col gap-1.5 text-sm text-textDim">
              Mot de passe
              <input
                type="password"
                autoComplete="new-password"
                required
                autoFocus
                minLength={10}
                aria-describedby="reset-rule"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="champ"
              />
            </label>
            <span id="reset-rule" className="text-xs text-textDim">
              Au moins 10 caractères.
            </span>
          </div>
          <button type="submit" disabled={reset.isPending} className="btn-primaire">
            {reset.isPending ? 'Un instant…' : 'Enregistrer et se connecter'}
          </button>
          {reset.isError && <ErrorBanner message={reset.error.message} />}
        </form>
      </main>
    </>
  )
}
