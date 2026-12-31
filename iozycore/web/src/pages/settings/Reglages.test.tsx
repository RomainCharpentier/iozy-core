/**
 * <b>The settings follow the account, apply at once, and say where they live.</b>
 *
 * <p>Lot 218: one panel for both apps. The silent defects it guards against:
 * a pseudo refused without its reason (or with the field emptied), a choice
 * that applies on screen but never reaches the account, a blindtest sound
 * saved on every step of a drag, a fallback to the device that the panel does
 * not admit, and the export or the restore lost again somewhere else.
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ReactNode } from 'react'
import { Reglages } from './Reglages'
import { applyStoredTheme } from '@/common/lib/theme'
import { mouvementReduit } from '@/common/lib/motion'
import { relireAccent } from '@/common/lib/accent'
import {
  EVENEMENT_PREFERENCE_CHOISIE,
  declarerEnregistrement,
  type ChoixPreference,
} from '@/common/lib/preferencesCompte'
import type { Compte } from '@/common/api/auth'

const auth = vi.hoisted(() => ({ useAuth: vi.fn() }))
vi.mock('@/common/hooks/useAuth', () => auth)
const api = vi.hoisted(() => ({ modifierCompte: vi.fn(), changePassword: vi.fn(), changeEmail: vi.fn() }))
vi.mock('@/common/api/auth', () => api)
const partage = vi.hoisted(() => ({ getProfileVisibility: vi.fn(), setProfileVisibility: vi.fn(), getActivitySharing: vi.fn(), setActivitySharing: vi.fn(), getRatingsSharing: vi.fn(), setRatingsSharing: vi.fn(), setAvatar: vi.fn(), removeAvatar: vi.fn() }))
vi.mock('@/common/api/share', () => partage)

const deletion = { mutate: vi.fn(), reset: vi.fn(), isPending: false, isError: false }

const COMPTE: Compte = {
  id: 'u1',
  email: 'romain@iozycore.local',
  pseudo: 'romain',
  admin: false,
  invite: false,
  preferences: { accent: null, appearance: null, titleComposition: null, blindtestSound: null, motion: null, collections: null, sorting: null },
}

function enrobage({ children }: { children: ReactNode }) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return (
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>{children}</MemoryRouter>
    </QueryClientProvider>
  )
}

function afficher(compte: Compte = COMPTE) {
  auth.useAuth.mockReturnValue({ compte, deletion })
  return render(<Reglages />, { wrapper: enrobage })
}

const choix: ChoixPreference[] = []
const ecoute = (e: Event) => choix.push((e as CustomEvent<ChoixPreference>).detail)

beforeEach(() => {
  vi.clearAllMocks()
  localStorage.clear()
  applyStoredTheme()
  relireAccent()
  declarerEnregistrement('repos')
  choix.length = 0
  window.addEventListener(EVENEMENT_PREFERENCE_CHOISIE, ecoute)
  api.modifierCompte.mockImplementation(async (m) => ({ ...COMPTE, ...m }))
  partage.getProfileVisibility.mockResolvedValue({ open: true })
  partage.setProfileVisibility.mockImplementation(async (open: boolean) => ({ open }))
  partage.getActivitySharing.mockResolvedValue({ shared: false })
  partage.setActivitySharing.mockImplementation(async (shared: boolean) => ({ shared }))
  partage.getRatingsSharing.mockResolvedValue({ shared: false })
  partage.setRatingsSharing.mockImplementation(async (shared: boolean) => ({ shared }))
})

afterEach(() => {
  window.removeEventListener(EVENEMENT_PREFERENCE_CHOISIE, ecoute)
  vi.useRealTimers()
})

describe('the pseudo', () => {
  it('is read, never changed: it is the address of the public page', () => {
    afficher()

    expect(screen.getByText(COMPTE.pseudo)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /pseudo/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
  })
})

describe('the public page', () => {
  it('shows its address while open, and closes in one choice', async () => {
    afficher()

    const adresse = await screen.findByRole('link', { name: /\/u\/romain$/ })
    expect(adresse).toHaveAttribute('href', expect.stringMatching(/\/u\/romain$/))

    await userEvent.click(screen.getByRole('radio', { name: 'Privé' }))

    expect(partage.setProfileVisibility).toHaveBeenCalledWith(false)
    await waitFor(() => expect(screen.queryByRole('link', { name: /\/u\/romain$/ })).not.toBeInTheDocument())
    expect(screen.getByRole('radio', { name: 'Privé' })).toBeChecked()
  })
})

describe('what friends see', () => {
  it('is nothing until it is opened, in one choice', async () => {
    afficher()

    const amis = within(await screen.findByRole('radiogroup', { name: 'Ajouts et notes' }))
    expect(amis.getByRole('radio', { name: 'Juste moi' })).toBeChecked()
    await userEvent.click(amis.getByRole('radio', { name: 'Mes amis' }))

    expect(partage.setActivitySharing.mock.calls[0][0]).toBe(true)
    await waitFor(() => expect(screen.getByRole('radio', { name: 'Mes amis' })).toBeChecked())
    expect(partage.setRatingsSharing).not.toHaveBeenCalled()
  })

  it('keeps the ratings off the public page until it is said', async () => {
    afficher()

    const notes = within(await screen.findByRole('radiogroup', { name: 'Classement par notes' }))
    expect(notes.getByRole('radio', { name: 'Juste moi' })).toBeChecked()
    await userEvent.click(notes.getByRole('radio', { name: 'Sur mon profil' }))

    expect(partage.setRatingsSharing.mock.calls[0][0]).toBe(true)
    await waitFor(() => expect(notes.getByRole('radio', { name: 'Sur mon profil' })).toBeChecked())
    expect(partage.setActivitySharing).not.toHaveBeenCalled()
  })
})

describe('the appearance and the color', () => {
  it('apply at once and are announced for the account', async () => {
    afficher()

    await userEvent.click(screen.getByRole('radio', { name: 'Clair' }))
    expect(document.documentElement.hasAttribute('data-theme')).toBe(false)
    expect(localStorage.getItem('iozycore.theme')).toBe('light')

    await userEvent.click(screen.getByRole('radio', { name: 'Vert-bleu' }))
    expect(screen.getByRole('radio', { name: 'Vert-bleu' })).toBeChecked()

    expect(choix).toEqual([{ appearance: 'LIGHT' }, { accent: 'TERRACOTTA' }])
  })

  it('offers to follow the system', async () => {
    afficher()

    await userEvent.click(within(screen.getByRole('radiogroup', { name: 'Apparence' })).getByRole('radio', { name: 'Système' }))

    expect(localStorage.getItem('iozycore.theme')).toBe('system')
    expect(choix).toEqual([{ appearance: 'SYSTEM' }])
  })

  it('reduces the animations, whatever the system says', async () => {
    afficher()
    expect(mouvementReduit()).toBe(false)

    await userEvent.click(screen.getByRole('radio', { name: 'Réduites' }))
    expect(mouvementReduit()).toBe(true)
    expect(document.documentElement.dataset.mouvement).toBe('reduit')

    await userEvent.click(within(screen.getByRole('radiogroup', { name: 'Animations' })).getByRole('radio', { name: 'Système' }))
    expect(mouvementReduit()).toBe(false)
  })
})

describe('the title languages', () => {
  it('read in one line, and their order changes with the arrows', async () => {
    afficher()
    expect(screen.getByText('Français, puis romaji')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Changer l’ordre' }))
    const ordre = () =>
      within(screen.getByRole('list', { name: 'Ordre des langues de titre' }))
        .getAllByRole('listitem')
        .map((li) => li.textContent ?? '')
    expect(screen.getByRole('button', { name: 'Monter Français' })).toBeDisabled()

    fireEvent.click(screen.getByRole('button', { name: 'Descendre Français' }))

    expect(ordre()[0]).toContain('Romaji')
    expect(screen.getByText('Romaji, puis français')).toBeInTheDocument()
    expect(choix.at(-1)?.titleComposition?.[0]).toEqual({ language: 'ROMAJI', enabled: true })
  })
})

describe('the blindtest sound', () => {
  it('shows IozyTest’s default until the account has one, and says so', () => {
    afficher()

    expect(screen.getByRole('switch', { name: 'Effets sonores' })).toBeChecked()
    expect(screen.getByText('70 %')).toBeInTheDocument()
    expect(screen.getByText(/Pas encore réglé sur ton compte/)).toBeInTheDocument()
  })

  it('is saved on the account when switched off', async () => {
    afficher()

    await userEvent.click(screen.getByRole('switch', { name: 'Effets sonores' }))

    expect(api.modifierCompte).toHaveBeenCalledWith({ preferences: { blindtestSound: { enabled: false, volume: 70 } } })
  })

  it('saves a volume once the slider rests, not at every step', async () => {
    vi.useFakeTimers()
    afficher({ ...COMPTE, preferences: { ...COMPTE.preferences!, blindtestSound: { enabled: true, volume: 40 } } })
    const curseur = screen.getByRole('slider', { name: 'Volume du blindtest' })

    fireEvent.change(curseur, { target: { value: '45' } })
    fireEvent.change(curseur, { target: { value: '50' } })
    fireEvent.change(curseur, { target: { value: '55' } })
    expect(api.modifierCompte).not.toHaveBeenCalled()
    await act(async () => {
      await vi.advanceTimersByTimeAsync(500)
    })

    expect(api.modifierCompte).toHaveBeenCalledTimes(1)
    expect(api.modifierCompte).toHaveBeenCalledWith({ preferences: { blindtestSound: { enabled: true, volume: 55 } } })
  })
})

describe('the blindtest volume', () => {
  const withSound = { ...COMPTE, preferences: { ...COMPTE.preferences!, blindtestSound: { enabled: true, volume: 40 } } }

  it('never turns the sound on again when it is cut right after a drag', async () => {
    vi.useFakeTimers()
    afficher(withSound)
    fireEvent.change(screen.getByRole('slider', { name: 'Volume du blindtest' }), { target: { value: '55' } })
    fireEvent.click(screen.getByRole('switch', { name: 'Effets sonores' }))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(500)
    })

    expect(api.modifierCompte.mock.calls).toEqual([[{ preferences: { blindtestSound: { enabled: false, volume: 55 } } }]])
  })

  it('stays cut when the slider moves before the account answered', async () => {
    vi.useFakeTimers()
    api.modifierCompte.mockReturnValue(new Promise(() => {}))
    afficher(withSound)
    fireEvent.click(screen.getByRole('switch', { name: 'Effets sonores' }))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(10)
    })

    expect(screen.getByRole('switch', { name: 'Effets sonores' })).not.toBeChecked()
    expect(screen.getByRole('slider', { name: 'Volume du blindtest' })).toBeDisabled()
  })

  it('is saved when the page is left before the slider rests', async () => {
    vi.useFakeTimers()
    const { unmount } = afficher(withSound)
    fireEvent.change(screen.getByRole('slider', { name: 'Volume du blindtest' }), { target: { value: '55' } })
    unmount()
    await act(async () => {
      await vi.advanceTimersByTimeAsync(500)
    })

    expect(api.modifierCompte.mock.calls).toEqual([[{ preferences: { blindtestSound: { enabled: true, volume: 55 } } }]])
  })
})

describe('where a setting lives', () => {
  it('admits when the account did not answer and the device keeps the choice', () => {
    afficher()
    expect(screen.getByRole('status')).toBeEmptyDOMElement()

    act(() => declarerEnregistrement('appareil'))

    expect(screen.getByRole('status')).toHaveTextContent('ce réglage reste sur cet appareil')
  })
})

describe('the data', () => {
  it('can be taken away and brought back from the account panel', () => {
    afficher()
    const monCompte = screen.getByRole('region', { name: 'Mon compte' })

    expect(within(monCompte).getByRole('link', { name: 'Télécharger en JSON' })).toHaveAttribute(
      'href',
      '/api/export/json',
    )
    expect(within(monCompte).getByRole('link', { name: /Télécharger en CSV/ })).toHaveAttribute(
      'href',
      '/api/export/csv',
    )
    expect(within(monCompte).getByRole('link', { name: 'Importer un fichier' })).toHaveAttribute(
      'href',
      '/profile/import',
    )
  })
})

describe('the photo', () => {
  it('is sent from the settings, next to the public page', async () => {
    partage.setAvatar.mockResolvedValue({ avatarVersion: 42 })
    afficher()

    await userEvent.click(await screen.findByRole('button', { name: 'Ajouter une photo' }))
    const champ = document.querySelector<HTMLInputElement>('input[type=file]')!
    await userEvent.upload(champ, new File(['x'], 'moi.png', { type: 'image/png' }))

    expect(partage.setAvatar).toHaveBeenCalledTimes(1)
  })

  it('can be removed once there is one', async () => {
    partage.removeAvatar.mockResolvedValue(undefined)
    afficher({ ...COMPTE, avatarVersion: 7 })

    await userEvent.click(await screen.findByRole('button', { name: 'Retirer la photo' }))
    expect(partage.removeAvatar).toHaveBeenCalled()
  })
})

it('changes the password with the current one, keeps what was typed on a refusal, and says who is signed out', async () => {
  const user = userEvent.setup()
  afficher()
  await user.click(screen.getByRole('button', { name: 'Changer le mot de passe' }))
  await user.type(screen.getByLabelText('Mot de passe actuel'), 'pas-le-bon')
  await user.type(screen.getByLabelText('Nouveau mot de passe'), 'un-tout-nouveau')
  api.changePassword.mockRejectedValueOnce(new Error("Ce n'est pas ton mot de passe actuel."))
  await user.click(screen.getByRole('button', { name: 'Enregistrer' }))
  expect(await screen.findByRole('alert')).toHaveTextContent("Ce n'est pas ton mot de passe actuel.")
  expect(screen.getByLabelText('Nouveau mot de passe')).toHaveValue('un-tout-nouveau')

  api.changePassword.mockResolvedValueOnce(undefined)
  await user.click(screen.getByRole('button', { name: 'Enregistrer' }))
  expect(await screen.findByText(/tes autres appareils sont déconnectés/)).toBeInTheDocument()
  expect(api.changePassword).toHaveBeenLastCalledWith('pas-le-bon', 'un-tout-nouveau')
  expect(screen.queryByLabelText('Mot de passe actuel')).not.toBeInTheDocument()
})

it('changes the address with the password, and keeps what was typed on a refusal', async () => {
  const user = userEvent.setup()
  afficher()
  await user.click(screen.getByRole('button', { name: 'Changer l’adresse e-mail' }))
  await user.type(screen.getByLabelText('Nouvelle adresse e-mail'), 'neuve@example.com')
  await user.type(screen.getByLabelText('Mot de passe actuel'), 'un-mot-de-passe')
  api.changeEmail.mockRejectedValueOnce(new Error('Un compte existe déjà avec cette adresse.'))
  await user.click(screen.getByRole('button', { name: 'Enregistrer' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Un compte existe déjà avec cette adresse.')
  expect(screen.getByLabelText('Nouvelle adresse e-mail')).toHaveValue('neuve@example.com')

  api.changeEmail.mockResolvedValueOnce(undefined)
  await user.click(screen.getByRole('button', { name: 'Enregistrer' }))
  expect(await screen.findByText('Adresse changée.')).toBeInTheDocument()
  expect(api.changeEmail).toHaveBeenLastCalledWith('un-mot-de-passe', 'neuve@example.com')
})

it('deletes the account only after the warning, the export and the password', async () => {
  const user = userEvent.setup()
  afficher()
  await user.click(screen.getByRole('button', { name: 'Supprimer mon compte' }))
  expect(screen.getByText(/Cette action est\s+irréversible/)).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Exporter mes données' })).toHaveAttribute('href', '/api/export/json')

  await user.click(screen.getByRole('button', { name: 'Supprimer définitivement' }))
  expect(deletion.mutate).not.toHaveBeenCalled()

  await user.type(screen.getByLabelText('Mot de passe actuel'), 'un-mot-de-passe')
  await user.click(screen.getByRole('button', { name: 'Supprimer définitivement' }))
  expect(deletion.mutate).toHaveBeenCalledExactlyOnceWith('un-mot-de-passe')
})
