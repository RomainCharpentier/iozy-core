import { useState, type FormEvent } from 'react'
import { useMutation } from '@tanstack/react-query'
import { changePassword } from '@/common/api/auth'

/** Changing one's password: closed until asked. The server asks for the current one and closes the other devices. */
export function ChangePassword({ email }: { email: string | null }) {
  const [open, setOpen] = useState(false)
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const change = useMutation({ mutationFn: () => changePassword(current, next), onSuccess: close })

  function close() {
    setOpen(false)
    setCurrent('')
    setNext('')
  }

  function send(event: FormEvent) {
    event.preventDefault()
    change.mutate()
  }

  if (!open) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => {
            change.reset()
            setOpen(true)
          }}
          aria-label="Changer le mot de passe"
          className="btn-secondaire"
        >
          Changer
        </button>
        {change.isSuccess && (
          <span role="status" className="text-sm text-textDim">
            Mot de passe changé, tes autres appareils sont déconnectés.
          </span>
        )}
      </div>
    )
  }
  return (
    <form onSubmit={send} className="flex max-w-sm flex-col gap-3">
      {/* Tells a password manager which account it must update. */}
      <input type="text" autoComplete="username" value={email ?? ''} readOnly hidden />
      <label className="flex flex-col gap-1.5 text-sm text-textDim">
        Mot de passe actuel
        <input
          type="password"
          autoComplete="current-password"
          required
          autoFocus
          value={current}
          onChange={(e) => setCurrent(e.target.value)}
          className="champ"
        />
      </label>
      <div className="flex flex-col gap-1.5">
        <label className="flex flex-col gap-1.5 text-sm text-textDim">
          Nouveau mot de passe
          <input
            type="password"
            autoComplete="new-password"
            required
            minLength={10}
            aria-describedby="nouveau-mot-de-passe-regle"
            value={next}
            onChange={(e) => setNext(e.target.value)}
            className="champ"
          />
        </label>
        <span id="nouveau-mot-de-passe-regle" className="text-xs text-textDim">
          Au moins 10 caractères.
        </span>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={change.isPending} className="btn-primaire">
          {change.isPending ? 'Un instant…' : 'Enregistrer'}
        </button>
        <button type="button" onClick={close} className="btn-discret">
          Annuler
        </button>
      </div>
      {change.isError && (
        <p role="alert" className="text-sm text-dangerText">
          {change.error.message}
        </p>
      )}
    </form>
  )
}
