import { useState, type FormEvent } from 'react'
import { Download, Trash2 } from 'lucide-react'
import { useAuth } from '@/common/hooks/useAuth'

/** Deleting one's own account: what is lost, the export next to it, then the password. Nothing undoes it. */
export function DeleteAccount({ email }: { email: string | null }) {
  const { deletion } = useAuth()
  const [open, setOpen] = useState(false)
  const [password, setPassword] = useState('')

  function send(event: FormEvent) {
    event.preventDefault()
    deletion.mutate(password)
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => {
          deletion.reset()
          setOpen(true)
        }}
        className="btn-discret self-start"
      >
        <Trash2 size={16} aria-hidden="true" />
        Supprimer mon compte
      </button>
    )
  }
  return (
    <form onSubmit={send} className="flex max-w-lg flex-col gap-3">
      <p id="suppression-irreversible" className="text-sm text-dangerText">
        Ton compte, ta collection, tes envies, tes notes et tes classements seront effacés. Cette action est
        irréversible.
      </p>
      <a href="/api/export/json" download className="btn-secondaire self-start">
        <Download size={16} aria-hidden="true" />
        Exporter mes données
      </a>
      {/* Tells a password manager which account this is. */}
      <input type="text" autoComplete="username" value={email ?? ''} readOnly hidden />
      <label className="flex max-w-sm flex-col gap-1.5 text-sm text-textDim">
        Mot de passe actuel
        <input
          type="password"
          autoComplete="current-password"
          required
          autoFocus
          aria-describedby="suppression-irreversible"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="champ"
        />
      </label>
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={deletion.isPending} className="btn-danger">
          {deletion.isPending ? 'Suppression…' : 'Supprimer définitivement'}
        </button>
        <button
          type="button"
          onClick={() => {
            setOpen(false)
            setPassword('')
          }}
          className="btn-discret"
        >
          Annuler
        </button>
      </div>
      {deletion.isError && (
        <p role="alert" className="text-sm text-dangerText">
          {deletion.error.message}
        </p>
      )}
    </form>
  )
}
