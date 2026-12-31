/**
 * <b>The gate, seen by someone who has not entered yet.</b>
 *
 * It is the only screen an unknown visitor sees, and it must read without a manual.
 * Three rules break silently here - the screen is shown, it just
 * offers the wrong thing:
 * <ul>
 *   <li>a <b>new</b> instance offers to create the first account, and says
 *       that it will take over the collection already saved; an instance in
 *       service offers to <b>sign in</b>;</li>
 *   <li>the <b>invitation code</b> only appears where it is required - the
 *       first account does not need one, and asking for it would suggest
 *       that one is needed;</li>
 *   <li>an instance <b>closed</b> to new accounts does not offer to
 *       create one: the link would only open a refusal;</li>
 *   <li>"<b>voir le catalogue</b>" is always offered - there is nothing to
 *       authorize, and the catalog belongs to nobody.</li>
 * </ul>
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ReactNode } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { AuthPage } from './AuthPage'
import { ConfirmEmailPage } from './ConfirmEmailPage'
import { FriendInvitationPage } from './FriendInvitationPage'
import { ToastProvider } from '@/common/components/Toast'
import { ApiError } from '@/common/api/client'

const api = vi.hoisted(() => ({
  lireEtatAuth: vi.fn(),
  lireCompte: vi.fn(),
  seConnecter: vi.fn(),
  creerCompte: vi.fn(),
  confirmEmail: vi.fn(),
  readFriendInvitation: vi.fn(),
  seDeconnecter: vi.fn(),
  entrerEnVisite: vi.fn(),
  resetPassword: vi.fn(),
}))

vi.mock('@/common/api/auth', () => api)
const showcase = vi.hoisted(() => ({ listShowcase: vi.fn() }))
vi.mock('@/common/api/showcase', async (original) => ({ ...(await original<object>()), ...showcase }))
const friends = vi.hoisted(() => ({ acceptFriendInvitation: vi.fn() }))
vi.mock('@/common/api/friends', () => friends)

const retour = vi.hoisted(() => ({ retournerApresConnexion: vi.fn() }))
vi.mock('@/common/lib/retourApresConnexion', () => retour)

function enrobage({ children }: { children: ReactNode }) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
}

/** Renders the screen for a given instance, once its state is known. */
async function ecran(etat: { aucunCompte: boolean; creationOuverte: boolean; openSignup?: boolean }) {
  api.lireEtatAuth.mockResolvedValue(etat)
  // Nobody is signed in: this is the NORMAL situation in front of this gate.
  api.lireCompte.mockRejectedValue(new ApiError(401, 'Non connecté'))
  render(<AuthPage />, { wrapper: enrobage })
  // The door stays shut until it knows what to offer.
  await screen.findByRole('button', { name: 'Voir le catalogue' })
}

beforeEach(() => {
  vi.clearAllMocks()
  localStorage.clear()
  showcase.listShowcase.mockResolvedValue([])
})

describe('which delivery is running', () => {
  it('can be read on the gate, without having to enter', async () => {
    // The gate replaces the whole shell, footer included: without this
    // line, the only screen seen when the user does NOT enter is also the only one
    // that does not say what is running.
    await ecran({ aucunCompte: false, creationOuverte: false })

    expect(await screen.findByText(/^Version /)).toBeInTheDocument()
  })
})

describe('an invitation link', () => {
  it('opens the creation on a closed instance, sends its secret and asks for no code', async () => {
    api.lireEtatAuth.mockResolvedValue({ aucunCompte: false, creationOuverte: false })
    api.lireCompte.mockRejectedValue(new ApiError(401, 'Non connecté'))
    api.creerCompte.mockResolvedValue({ id: 'u2', email: 'carla@example.com', pseudo: 'carla', admin: false })
    const onEntered = vi.fn()
    render(<AuthPage invitation="secret" onEntered={onEntered} />, { wrapper: enrobage })

    await userEvent.type(await screen.findByLabelText('Pseudo'), 'carla')
    await userEvent.type(screen.getByLabelText('Adresse e-mail'), 'carla@example.com')
    await userEvent.type(screen.getByLabelText('Mot de passe'), 'un-mot-de-passe')
    expect(screen.queryByLabelText(/invitation/i)).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Créer mon compte' }))

    await waitFor(() => expect(onEntered).toHaveBeenCalled())
    expect(api.creerCompte.mock.calls[0][0]).toMatchObject({ codeInvitation: 'secret' })
  })
})

describe('a new instance', () => {
  it('offers to create the first account, and says what it takes over', async () => {
    await ecran({ aucunCompte: true, creationOuverte: true })

    await waitFor(() => expect(screen.getByRole('heading', { name: 'Créer un compte' })).toBeInTheDocument())
    expect(screen.getByText(/reprend la collection déjà enregistrée/)).toBeInTheDocument()
  })

  it('does not ask for an invitation code for the first account', async () => {
    await ecran({ aucunCompte: true, creationOuverte: true })

    await waitFor(() => expect(screen.getByRole('heading', { name: 'Créer un compte' })).toBeInTheDocument())
    expect(screen.queryByLabelText(/invitation/i)).not.toBeInTheDocument()
  })

  it('announces the minimum length rather than letting a refusal reveal it', async () => {
    await ecran({ aucunCompte: true, creationOuverte: true })

    await waitFor(() => expect(screen.getByText('Au moins 10 caractères.')).toBeInTheDocument())
  })

  it('requires a username, and attaches its rule to the field', async () => {
    await ecran({ aucunCompte: true, creationOuverte: true })

    // Optional until 2026-08-29: left empty, it fell back to the e-mail
    // address, which was then shown on the menu avatar.
    await waitFor(() => expect(screen.getByLabelText('Pseudo')).toBeRequired())
    // The rule is ATTACHED to the field (aria-describedby), not only placed
    // next to it: without this link, it exists only for who sees the screen.
    expect(screen.getByLabelText('Pseudo')).toHaveAccessibleDescription(
      '3 à 24 caractères, sans espace.',
    )
  })

  it('sends the typed username, without its edge spaces', async () => {
    await ecran({ aucunCompte: true, creationOuverte: true })
    await waitFor(() => expect(screen.getByLabelText('Pseudo')).toBeInTheDocument())
    api.creerCompte.mockResolvedValue({ id: 'u1', email: 'romain@example.com', pseudo: 'romain', admin: true })

    await userEvent.type(screen.getByLabelText('Adresse e-mail'), 'romain@example.com')
    await userEvent.type(screen.getByLabelText('Mot de passe'), 'un-mot-de-passe')
    await userEvent.type(screen.getByLabelText('Pseudo'), '  romain  ')
    await userEvent.click(screen.getByRole('button', { name: 'Créer mon compte' }))

    // Only the first argument: TanStack Query adds a second one
    // (its mutation context), which says nothing about what was typed.
    await waitFor(() => expect(api.creerCompte).toHaveBeenCalled())
    expect(api.creerCompte.mock.calls[0][0]).toEqual({
      email: 'romain@example.com',
      motDePasse: 'un-mot-de-passe',
      pseudo: 'romain',
      codeInvitation: undefined,
    })
  })

  it('shows the server refusal when the username is already taken', async () => {
    // Unlike a sign-in failure, this refusal is EXPLICIT: a
    // username is public by design, hiding it would only stop the
    // person from choosing another one.
    await ecran({ aucunCompte: true, creationOuverte: true })
    await waitFor(() => expect(screen.getByLabelText('Pseudo')).toBeInTheDocument())
    api.creerCompte.mockRejectedValue(new Error('Ce pseudo est déjà pris.'))

    await userEvent.type(screen.getByLabelText('Adresse e-mail'), 'romain@example.com')
    await userEvent.type(screen.getByLabelText('Mot de passe'), 'un-mot-de-passe')
    await userEvent.type(screen.getByLabelText('Pseudo'), 'romain')
    await userEvent.click(screen.getByRole('button', { name: 'Créer mon compte' }))

    expect(await screen.findByText('Ce pseudo est déjà pris.')).toBeInTheDocument()
  })
})

describe('an instance in service', () => {
  it('offers to sign in', async () => {
    await ecran({ aucunCompte: false, creationOuverte: false })

    await waitFor(() => expect(screen.getByRole('heading', { name: 'Se connecter' })).toBeInTheDocument())
  })

  it('does not offer to create an account when creation is closed', async () => {
    await ecran({ aucunCompte: false, creationOuverte: false })

    await waitFor(() => expect(screen.getByRole('heading', { name: 'Se connecter' })).toBeInTheDocument())
    expect(screen.queryByRole('button', { name: /Créer un compte/ })).not.toBeInTheDocument()
  })

  it('asks for the invitation code as soon as the user switches to creation', async () => {
    await ecran({ aucunCompte: false, creationOuverte: true })
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Se connecter' })).toBeInTheDocument())

    await userEvent.click(screen.getByRole('button', { name: /Créer un compte avec une invitation/ }))

    expect(screen.getByLabelText(/invitation/i)).toBeRequired()
  })
})

describe('an open sign-up', () => {
  async function signUp() {
    await ecran({ aucunCompte: false, creationOuverte: true, openSignup: true })
    expect(screen.queryByLabelText(/invitation/i)).not.toBeInTheDocument()
    await userEvent.type(screen.getByLabelText('Adresse e-mail'), 'ana@example.com')
    await userEvent.type(screen.getByLabelText('Mot de passe'), 'un-mot-de-passe')
    await userEvent.type(screen.getByLabelText('Pseudo'), 'ana')
    await userEvent.click(screen.getByRole('button', { name: 'Créer mon compte' }))
  }

  it('opens on the sign-up for a new browser, on the sign-in once someone entered', async () => {
    await ecran({ aucunCompte: false, creationOuverte: true, openSignup: true })
    expect(screen.getByRole('heading', { name: 'Créer un compte' })).toBeInTheDocument()
    api.seConnecter.mockResolvedValue({ id: 'u1', email: 'ana@example.com', pseudo: 'ana', admin: false })
    await userEvent.click(screen.getByRole('button', { name: 'J’ai déjà un compte' }))
    await userEvent.type(screen.getByLabelText('Adresse e-mail'), 'ana@example.com')
    await userEvent.type(screen.getByLabelText('Mot de passe'), 'un-mot-de-passe')
    await userEvent.click(screen.getByRole('button', { name: 'Se connecter' }))
    await waitFor(() => expect(retour.retournerApresConnexion).toHaveBeenCalled())
    cleanup()

    await ecran({ aucunCompte: false, creationOuverte: true, openSignup: true })
    expect(screen.getByRole('heading', { name: 'Se connecter' })).toBeInTheDocument()
  })

  it('says where the link went, and gives the form back to correct the address', async () => {
    api.creerCompte.mockResolvedValue(null)
    await signUp()

    expect(await screen.findByRole('status')).toHaveTextContent('ana@example.com')
    expect(retour.retournerApresConnexion).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Changer d’adresse' }))
    expect(screen.getByLabelText('Adresse e-mail')).toHaveValue('ana@example.com')
  })

  it('enters at once when no confirmation is asked', async () => {
    api.creerCompte.mockResolvedValue({ id: 'u2', email: 'ana@example.com', pseudo: 'ana', admin: false })
    await signUp()

    await waitFor(() => expect(retour.retournerApresConnexion).toHaveBeenCalled())
  })
})

describe('the confirmation link', () => {
  it('opens the account on a click, and says when it is no longer valid', async () => {
    window.location.hash = '#secret'
    api.lireCompte.mockRejectedValue(new ApiError(401, 'Non connecté'))
    api.confirmEmail.mockRejectedValue(new Error('Ce lien n’est plus valable.'))
    render(<MemoryRouter><ConfirmEmailPage /></MemoryRouter>, { wrapper: enrobage })
    expect(api.confirmEmail).not.toHaveBeenCalled()

    await userEvent.click(screen.getByRole('button', { name: 'Confirmer et entrer' }))
    expect(api.confirmEmail.mock.lastCall![0]).toBe('secret')
    expect(await screen.findByRole('alert')).toHaveTextContent('Ce lien n’est plus valable.')
    window.location.hash = ''
  })
})

describe('the link of a friend', () => {
  const TOM = { id: 'u2', email: 'tom@example.com', pseudo: 'tom', admin: false }

  async function open(canCreateAccount = true) {
    window.location.hash = '#secret'
    api.lireEtatAuth.mockResolvedValue({ aucunCompte: false, creationOuverte: canCreateAccount, openSignup: canCreateAccount })
    api.readFriendInvitation.mockResolvedValue({ pseudo: 'lea', avatarVersion: null, canCreateAccount })
    friends.acceptFriendInvitation.mockResolvedValue(undefined)
    render(
      <ToastProvider>
        <MemoryRouter initialEntries={['/ami']}>
          <Routes>
            <Route path="/ami" element={<FriendInvitationPage />} />
            <Route path="/" element={<p>accueil</p>} />
          </Routes>
        </MemoryRouter>
      </ToastProvider>,
      { wrapper: enrobage },
    )
    expect(await screen.findByRole('heading', { name: 'lea t’invite' })).toBeInTheDocument()
  }
  afterEach(() => {
    window.location.hash = ''
  })

  it('takes one click with an account', async () => {
    api.lireCompte.mockResolvedValue(TOM)
    await open()
    expect(friends.acceptFriendInvitation).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Devenir amis' }))

    expect(await screen.findByText('accueil')).toBeInTheDocument()
    expect(friends.acceptFriendInvitation).toHaveBeenCalledWith('secret')
    expect(screen.getByText('lea et toi êtes amis')).toBeInTheDocument()
  })

  it('says when it is no longer valid', async () => {
    api.lireCompte.mockResolvedValue(TOM)
    api.lireEtatAuth.mockResolvedValue({ aucunCompte: false, creationOuverte: true, openSignup: true })
    api.readFriendInvitation.mockRejectedValue(new ApiError(404, 'Introuvable'))
    render(<MemoryRouter><ToastProvider><FriendInvitationPage /></ToastProvider></MemoryRouter>, { wrapper: enrobage })
    expect(await screen.findByRole('alert')).toHaveTextContent('Ce lien n’est plus valable')
  })

  it('goes with the new account, and asks nothing more', async () => {
    api.lireCompte.mockRejectedValue(new ApiError(401, 'Non connecté'))
    api.creerCompte.mockResolvedValue(TOM)
    await open()
    await userEvent.type(screen.getByLabelText('Adresse e-mail'), 'tom@example.com')
    await userEvent.type(screen.getByLabelText('Mot de passe'), 'un-mot-de-passe')
    await userEvent.type(screen.getByLabelText('Pseudo'), 'tom')
    await userEvent.click(screen.getByRole('button', { name: 'Créer mon compte' }))

    expect(await screen.findByText('accueil')).toBeInTheDocument()
    expect(api.creerCompte.mock.lastCall![0]).toMatchObject({ codeInvitation: 'secret' })
    expect(friends.acceptFriendInvitation).not.toHaveBeenCalled()
  })

  it('becomes a friend on signing in, and offers no account the link cannot create', async () => {
    api.lireCompte.mockRejectedValue(new ApiError(401, 'Non connecté'))
    api.seConnecter.mockResolvedValue(TOM)
    await open(false)
    expect(screen.queryByRole('button', { name: /Créer un compte/ })).not.toBeInTheDocument()
    await userEvent.type(screen.getByLabelText('Adresse e-mail'), 'tom@example.com')
    await userEvent.type(screen.getByLabelText('Mot de passe'), 'un-mot-de-passe')
    await userEvent.click(screen.getByRole('button', { name: 'Se connecter' }))

    expect(await screen.findByText('accueil')).toBeInTheDocument()
    expect(friends.acceptFriendInvitation).toHaveBeenCalledWith('secret')
  })
})

describe('a refusal', () => {
  it('leaves with the form it answered, and never hides the next one', async () => {
    await ecran({ aucunCompte: false, creationOuverte: true })
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Se connecter' })).toBeInTheDocument())
    api.seConnecter.mockRejectedValue(new Error('Adresse ou mot de passe incorrect.'))
    api.entrerEnVisite.mockRejectedValue(new Error('Le serveur ne répond pas.'))
    await userEvent.type(screen.getByLabelText('Adresse e-mail'), 'romain@example.com')
    await userEvent.type(screen.getByLabelText('Mot de passe'), 'un-mot-de-passe')
    await userEvent.click(screen.getByRole('button', { name: 'Se connecter' }))
    expect(await screen.findByText('Adresse ou mot de passe incorrect.')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Voir le catalogue' }))
    expect(await screen.findByText('Le serveur ne répond pas.')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: /Créer un compte avec une invitation/ }))
    expect(screen.queryByText('Le serveur ne répond pas.')).not.toBeInTheDocument()
    expect(screen.queryByText('Adresse ou mot de passe incorrect.')).not.toBeInTheDocument()
  })
})

describe('the covers behind the door', () => {
  it('are drawn, title included, for the ones the server has not', async () => {
    showcase.listShowcase.mockResolvedValue(['berserk'])
    await ecran({ aucunCompte: false, creationOuverte: false })

    expect((await screen.findAllByText('Azul')).length).toBeGreaterThan(0)
    expect(screen.queryByText('Berserk')).not.toBeInTheDocument()
  })

  it('never hold the form back', async () => {
    showcase.listShowcase.mockReturnValue(new Promise(() => {}))
    await ecran({ aucunCompte: false, creationOuverte: false })

    expect(screen.getByLabelText('Adresse e-mail')).toBeInTheDocument()
  })
})

describe('an answer on its way', () => {
  it('keeps its form: switching would lose it', async () => {
    await ecran({ aucunCompte: false, creationOuverte: true })
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Se connecter' })).toBeInTheDocument())
    api.seConnecter.mockReturnValue(new Promise(() => {}))
    await userEvent.type(screen.getByLabelText('Adresse e-mail'), 'romain@example.com')
    await userEvent.type(screen.getByLabelText('Mot de passe'), 'un-mot-de-passe')
    await userEvent.click(screen.getByRole('button', { name: 'Se connecter' }))

    await waitFor(() => expect(screen.getByRole('button', { name: /Créer un compte avec une invitation/ })).toBeDisabled())
  })
})

describe('the sign-in', () => {
  it('sends what was typed, and nothing else', async () => {
    await ecran({ aucunCompte: false, creationOuverte: false })
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Se connecter' })).toBeInTheDocument())
    api.seConnecter.mockResolvedValue({ id: 'u1', email: 'romain@example.com', pseudo: 'romain', admin: true })

    await userEvent.type(screen.getByLabelText('Adresse e-mail'), '  romain@example.com  ')
    await userEvent.type(screen.getByLabelText('Mot de passe'), 'un-mot-de-passe')
    await userEvent.click(screen.getByRole('button', { name: 'Se connecter' }))

    await waitFor(() =>
      // The address has its edge spaces removed; the password
      // is sent as it is - a space is a character like any other there.
      expect(api.seConnecter).toHaveBeenCalledWith('romain@example.com', 'un-mot-de-passe'),
    )
  })

  it('shows the server refusal as it is, without rewording it', async () => {
    // The server decides what is said: it deliberately returns the
    // same message for an unknown address and a wrong password.
    await ecran({ aucunCompte: false, creationOuverte: false })
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Se connecter' })).toBeInTheDocument())
    api.seConnecter.mockRejectedValue(new Error('Adresse ou mot de passe incorrect.'))

    await userEvent.type(screen.getByLabelText('Adresse e-mail'), 'romain@example.com')
    await userEvent.type(screen.getByLabelText('Mot de passe'), 'mauvais-mot-de-passe')
    await userEvent.click(screen.getByRole('button', { name: 'Se connecter' }))

    expect(await screen.findByText('Adresse ou mot de passe incorrect.')).toBeInTheDocument()
  })
})

/**
 * <b>The fourth way out: entering without an account.</b>
 *
 * It leads to the CATALOG - the works the instance knows - and not to the
 * collection of someone. No setting conditions it: there is nothing to
 * authorize, and nothing personal comes out of it.
 */
describe('the visit without an account', () => {
  it('is offered without condition', async () => {
    await ecran({ aucunCompte: false, creationOuverte: false })

    expect(await screen.findByRole('button', { name: 'Voir le catalogue' })).toBeInTheDocument()
  })

  it('opens the visit session without asking to type anything', async () => {
    await ecran({ aucunCompte: false, creationOuverte: false })
    api.entrerEnVisite.mockResolvedValue({
      id: null,
      email: null,
      pseudo: 'Visiteur',
      admin: false,
      invite: true,
    })

    await userEvent.click(await screen.findByRole('button', { name: 'Voir le catalogue' }))

    await waitFor(() => expect(api.entrerEnVisite).toHaveBeenCalled())
  })
})

/**
 * Another app of the site (IozyTest) sends here to sign in and expects the
 * person back once it is done: the gate hands over as soon as a session is
 * open - and never before, a refusal keeps the person here.
 */
describe('the return to the app that sent here', () => {
  it('happens once a session is open, not on a refusal', async () => {
    await ecran({ aucunCompte: false, creationOuverte: false })
    api.seConnecter.mockRejectedValueOnce(new ApiError(401, 'adresse ou mot de passe incorrect'))
    await userEvent.type(screen.getByLabelText('Adresse e-mail'), 'moi@exemple.fr')
    await userEvent.type(screen.getByLabelText('Mot de passe'), 'un-mauvais-mot-de-passe')
    await userEvent.click(screen.getByRole('button', { name: 'Se connecter' }))
    await waitFor(() => expect(api.seConnecter).toHaveBeenCalled())
    expect(retour.retournerApresConnexion).not.toHaveBeenCalled()

    api.entrerEnVisite.mockResolvedValue({ id: null, email: null, pseudo: 'Visiteur', admin: false, invite: true })
    await userEvent.click(await screen.findByRole('button', { name: 'Voir le catalogue' }))
    await waitFor(() => expect(retour.retournerApresConnexion).toHaveBeenCalledTimes(1))
  })
})
