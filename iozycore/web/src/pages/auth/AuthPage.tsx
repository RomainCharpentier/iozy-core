import { useState, type ComponentProps, type FormEvent } from 'react'
import { Eye, EyeOff, MailCheck } from 'lucide-react'
import { ErrorBanner } from '@/common/components/ErrorBanner'
import { Brand } from '@/common/components/layout/Brand'
import { PiedDePage } from '@/common/components/layout/PiedDePage'
import { useAuth } from '@/common/hooks/useAuth'
import type { FriendInvitation } from '@/common/api/auth'
import { isKnownBrowser } from '@/common/lib/knownBrowser'
import { Diagonal } from './Diagonal'
import { InvitedBy } from './InvitedBy'

/**
 * The gate, screen side.
 *
 * <h2>One screen, three situations</h2>
 * A new instance has no account: it offers to <b>create the
 * first one</b>, which will take over the collection already in the database. An instance in
 * service offers to <b>sign in</b>, and only opens creation if
 * anyone may sign up, or if the operator has configured an invitation code.
 * Where anyone may sign up, a browser nobody ever signed in from starts there. Three separate screens
 * would have the same error to show three times.
 *
 * <h2>What is not said</h2>
 * A sign-in refusal says "adresse ou mot de passe incorrect" and nothing
 * more: the server decides this, and it deliberately returns the same
 * message in both cases - telling them apart would offer an account existence
 * test to someone who has none.
 *
 * <h2>And a fourth way out, always open</h2>
 * "Voir le catalogue" leads to the <b>catalog</b>: the works the instance
 * knows, read-only. Nothing that anyone owns, rates or
 * wishes for - this data belongs to accounts, and a visitor is not
 * one. No setting conditions this button: there is nothing to authorize.
 *
 * <p>Outside {@code AppShell}: someone who is not signed in must see
 * neither the navigation, nor any collection counter.
 */
export function AuthPage({
  invitation,
  invitedBy,
  onEntered,
}: {
  invitation?: string
  /** The friend whose link was opened. */
  invitedBy?: FriendInvitation
  onEntered?: (way: 'created' | 'signed-in' | 'visit') => void
} = {}) {
  const { doorPending, aucunCompteSurLInstance, creationOuverte, openSignup, connexion, creation, visite } = useAuth()
  const [mode, setMode] = useState<'connexion' | 'creation' | null>(null)
  const [email, setEmail] = useState('')
  const [motDePasse, setMotDePasse] = useState('')
  const [pseudo, setPseudo] = useState('')
  const [codeInvitation, setCodeInvitation] = useState('')

  // Read once: signing in from here must not change the form on its way out.
  const [known] = useState(isKnownBrowser)

  // The default mode follows the instance; an explicit click replaces it.
  const modeCourant = mode ?? (aucunCompteSurLInstance || invitation || (openSignup && !known) ? 'creation' : 'connexion')
  const enCreation = modeCourant === 'creation'
  const enCours = connexion.isPending || creation.isPending || visite.isPending
  // The account waits for its address to be confirmed.
  const linkSent = enCreation && creation.data === null
  const echec = connexion.error ?? creation.error ?? visite.error

  /** One refusal at a time: the last gesture clears what the others left. */
  function clearRefusals() {
    connexion.reset()
    creation.reset()
    visite.reset()
  }

  function envoyer(evenement: FormEvent) {
    evenement.preventDefault()
    clearRefusals()
    if (enCreation) {
      creation.mutate({
        email: email.trim(),
        motDePasse,
        pseudo: pseudo.trim(),
        codeInvitation: invitation || codeInvitation.trim() || undefined,
      }, { onSuccess: (compte) => compte && onEntered?.('created') })
    } else {
      connexion.mutate({ email: email.trim(), motDePasse }, { onSuccess: () => onEntered?.('signed-in') })
    }
  }

  const closed = !openSignup && !aucunCompteSurLInstance
  const form = linkSent ? (
    <div role="status" className="flex flex-col items-center gap-3.5 text-center">
      <MailCheck size={40} aria-hidden="true" className="text-accentText" />
      <h2 className={TITLE}>Regarde tes e-mails</h2>
      <p className="text-corps break-all text-textDim">{email.trim()}</p>
      <button type="button" onClick={() => creation.reset()} className="btn-secondaire">
        Changer d’adresse
      </button>
    </div>
  ) : (
    // A key per form: the first field of the sign-in takes the focus when it opens.
    <form key={modeCourant} onSubmit={envoyer} className="flex flex-col gap-3.5">
      <h2 className={`max-lg:sr-only ${TITLE}`}>{enCreation ? 'Créer un compte' : 'Se connecter'}</h2>

      {enCreation && (
        <Field
          id="auth-pseudo"
          label="Pseudo"
          // Written BEFORE typing, not returned as a refusal after: the server
          // stays the only judge (it knows the usernames already taken).
          rule="3 à 24 caractères, sans espace."
          autoComplete="nickname"
          minLength={3}
          maxLength={24}
          value={pseudo}
          onChange={setPseudo}
        />
      )}
      <Field
        id="auth-email"
        label="Adresse e-mail"
        type="email"
        autoComplete="email"
        // Never on a phone, where the keyboard would cover the page.
        autoFocus={!enCreation && !!window.matchMedia?.('(min-width: 1024px) and (pointer: fine)').matches}
        value={email}
        onChange={setEmail}
      />
      <Field
        id="auth-mot-de-passe"
        label="Mot de passe"
        type="password"
        rule={enCreation ? 'Au moins 10 caractères.' : undefined}
        // Tells the password manager whether it should offer to
        // make one up or to read again the one it already has.
        autoComplete={enCreation ? 'new-password' : 'current-password'}
        minLength={enCreation ? 10 : undefined}
        value={motDePasse}
        onChange={setMotDePasse}
      />
      {/* The first account needs no code, and showing the field then would
          suggest that one is needed. */}
      {enCreation && closed && !invitation && (
        <Field id="auth-invitation" label="Code d’invitation" value={codeInvitation} onChange={setCodeInvitation} />
      )}

      <button type="submit" disabled={enCours} className="btn-primaire min-h-[46px] text-[15px]">
        {enCours ? 'Un instant…' : enCreation ? 'Créer mon compte' : 'Se connecter'}
      </button>
      {echec && (
        <div role="alert">
          <ErrorBanner message={echec.message} />
        </div>
      )}
    </form>
  )

  return (
    <div className="relative isolate flex min-h-dvh flex-col overflow-clip">
      <Diagonal />
      <header className="iozy-barre iozy-barre--eclatee">
        <Brand compact />
        {/* Offered only when it leads somewhere: on an instance closed to new
            accounts, it would only open a refusal. */}
        {!doorPending && !aucunCompteSurLInstance && (creationOuverte || invitation) && (
          <button
            type="button"
            onClick={() => {
              clearRefusals()
              setMode(enCreation ? 'connexion' : 'creation')
            }}
            // The answer on its way belongs to this form: leaving it would lose the refusal, or the way in.
            disabled={enCours}
            className="btn-secondaire ml-auto"
          >
            {enCreation ? 'J’ai déjà un compte' : (
              <span>
                Créer un compte{' '}
                {closed && !invitation && <span className="max-sm:sr-only">avec une invitation</span>}
              </span>
            )}
          </button>
        )}
      </header>
      {/* The form waits for what the door offers, so it never turns into another under the hand. */}
      <main className="mx-auto flex w-[min(100%-2rem,28rem)] flex-1 flex-col justify-end gap-6 pt-44 pb-6 lg:w-[min(100%-48px,var(--largeur-page))] lg:flex-row lg:items-center lg:justify-between lg:gap-16 lg:py-10">
        {!doorPending && (
          <>
            <div className="diagonale-mots lg:w-[calc(min(100vw-48px,var(--largeur-page))*0.574)] lg:shrink">
              {invitedBy ? (
                <InvitedBy {...invitedBy} />
              ) : (
                <>
                  <h1 className="font-display text-[41px] leading-[1.02] font-bold tracking-[-0.04em] text-balance text-textPrimary lg:text-[length:calc(min(100vw-48px,var(--largeur-page))*0.0748)]">
                    L’application centrale de tes collections
                  </h1>
                  {aucunCompteSurLInstance && (
                    <p className="mt-4 text-corps text-textDim lg:mt-8 lg:max-w-[34rem] lg:text-xl">
                      Personne n’a encore de compte ici. Le premier créé reprend la collection déjà enregistrée.
                    </p>
                  )}
                </>
              )}
            </div>
            <div className="flex flex-col gap-3 lg:w-[400px] lg:shrink-0 lg:rounded-[22px] lg:bg-surface lg:p-7 lg:shadow-[0_30px_90px_rgb(0_0_0/0.45)] lg:[[data-theme=light]_&]:shadow-[0_10px_40px_rgb(35_30_26/0.14)]">
              {form}
              {/* Always offered: the catalog belongs to nobody, there is nothing to authorize. */}
              <button
                type="button"
                onClick={() => {
                  clearRefusals()
                  visite.mutate(undefined, { onSuccess: () => onEntered?.('visit') })
                }}
                disabled={enCours}
                className="btn-discret self-center"
              >
                {visite.isPending ? 'Un instant…' : 'Voir le catalogue'}
              </button>
            </div>
          </>
        )}
      </main>
      {/* Which delivery is running - here more than elsewhere: when one does not
          enter, the first question is to know what is online. */}
      <div className="pb-4">
        <PiedDePage sansSession />
      </div>
    </div>
  )
}

const TITLE = 'font-display text-[27px] leading-tight font-bold tracking-[-0.04em] text-textPrimary'

/** A field of the door. Its rule sits in the empty field, and stays its description once it is filled. */
function Field({
  id,
  label,
  rule,
  value,
  onChange,
  type = 'text',
  ...input
}: Omit<ComponentProps<'input'>, 'onChange' | 'value'> & { id: string; label: string; rule?: string; value: string; onChange: (value: string) => void }) {
  const [shown, setShown] = useState(false)
  const secret = type === 'password'
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm text-textDim">
        {label}
      </label>
      <div className="relative flex items-center">
        <input
          {...input}
          id={id}
          type={secret && shown ? 'text' : type}
          required
          aria-describedby={rule && `${id}-regle`}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={`champ min-h-[46px] w-full text-[15px] ${secret ? 'pr-12' : ''}`}
        />
        {/* Outside the label: inside it, the rule would be part of the field NAME. */}
        {rule && (
          <span id={`${id}-regle`} className={value ? 'sr-only' : 'pointer-events-none absolute right-4.5 text-xs text-textDim'}>
            {rule}
          </span>
        )}
        {secret && (value || !rule) && (
          <button
            type="button"
            aria-label="Afficher la saisie"
            aria-pressed={shown}
            onClick={() => setShown(!shown)}
            className="absolute right-0.5 flex size-11 items-center justify-center rounded-full text-textDim hover:text-textPrimary"
          >
            {shown ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
          </button>
        )}
      </div>
    </div>
  )
}
