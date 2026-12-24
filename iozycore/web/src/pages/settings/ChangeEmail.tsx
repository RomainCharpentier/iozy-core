import { useState, type FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { changeEmail } from '@/common/api/auth'
import { queryKeys } from '@/common/lib/queryKeys'

/** Changing the address that signs in: closed until asked. The server asks for the password; every session goes on. */
export function ChangeEmail() {
  const queryClient = useQueryClient()
  const [open, setOpen] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const change = useMutation({
    mutationFn: () => changeEmail(password, email),
    onSuccess: () => {
      close()
      return queryClient.invalidateQueries({ queryKey: queryKeys.auth.compte })
    },
  })

  function close() {
    setOpen(false)
    setEmail('')
    setPassword('')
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
          aria-label="Changer l’adresse e-mail"
          className="btn-secondaire"
        >
          Changer
        </button>
        {change.isSuccess && (
          <span role="status" className="text-sm text-textDim">
            Adresse changée.
          </span>
        )}
      </div>
    )
  }
  return (
    <form onSubmit={send} className="flex max-w-sm flex-col gap-3">
      <label className="flex flex-col gap-1.5 text-sm text-textDim">
        Nouvelle adresse e-mail
        <input
          type="email"
          autoComplete="email"
          required
          autoFocus
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="champ"
        />
      </label>
      <label className="flex flex-col gap-1.5 text-sm text-textDim">
        Mot de passe actuel
        <input
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="champ"
        />
      </label>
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
