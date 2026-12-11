/**
 * <b>Profil is the public page, seen by its owner (2026-12-11).</b>
 *
 * <p>The photo and the favorites first, then the collection and the wishes:
 * what a visitor of /u/pseudo sees. The settings left for Réglages; the
 * pseudo cannot change.
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { SharedSpaceDto } from '@/common/types/share'
import { ProfilePage } from './ProfilePage'

const auth = vi.hoisted(() => ({ useAuth: vi.fn() }))
vi.mock('@/common/hooks/useAuth', () => auth)
const partage = vi.hoisted(() => ({
  getMySpace: vi.fn(),
  getProfileVisibility: vi.fn(),
  setAvatar: vi.fn(),
  removeAvatar: vi.fn(),
}))
vi.mock('@/common/api/share', async (actual) => ({ ...(await actual<object>()), ...partage }))

const espace: SharedSpaceDto = {
  favorites: [{ title: 'Mononoke', coverImageUrl: null }],
  collection: [{ label: 'Manga', items: [{ title: 'Akira', coverImageUrl: null, editions: [], ownedVolumeCount: 2, totalVolumes: 6 }] }],
  wishlist: [],
  avatarVersion: null,
}

function afficher(data: SharedSpaceDto = espace, open = true) {
  auth.useAuth.mockReturnValue({
    compte: { id: 'u1', email: 'moi@example.com', pseudo: 'romain', admin: false, invite: false, preferences: null },
  })
  partage.getMySpace.mockResolvedValue(data)
  partage.getProfileVisibility.mockResolvedValue({ open })
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <ProfilePage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

beforeEach(() => vi.clearAllMocks())

describe('the profile', () => {
  it('is the same page visitors see: the pseudo, the favorites first, then the collection', async () => {
    afficher()

    expect(await screen.findByRole('heading', { name: /^Favoris/ })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'romain' })).toBeInTheDocument()
    expect(screen.getAllByText('Mononoke').length).toBeGreaterThan(0)
    expect(screen.getByText('2 tomes sur 6')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /pseudo/i })).not.toBeInTheDocument()
  })

  it('says how to choose favorites while there is none', async () => {
    afficher({ ...espace, favorites: [] })

    expect(await screen.findByText(/l’étoile de sa fiche/)).toBeInTheDocument()
  })

  it('says when nobody else sees it, and where to open it', async () => {
    afficher(espace, false)

    expect(await screen.findByText(/personne d’autre ne le voit/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Le rendre public dans Réglages' })).toHaveAttribute('href', '/settings')
  })

  it('leads to the settings, which are no longer on it', async () => {
    afficher()

    await screen.findByRole('heading', { name: /^Favoris/ })
    expect(screen.getByRole('link', { name: 'Réglages' })).toHaveAttribute('href', '/settings')
    expect(screen.queryByRole('heading', { name: 'Couleur' })).not.toBeInTheDocument()
  })
})

describe('the photo', () => {
  it('is sent from the profile and shown at once', async () => {
    partage.setAvatar.mockResolvedValue({ avatarVersion: 42 })
    afficher()

    await userEvent.click(await screen.findByRole('button', { name: 'Ajouter une photo' }))
    const champ = document.querySelector<HTMLInputElement>('input[type=file]')!
    await userEvent.upload(champ, new File(['x'], 'moi.png', { type: 'image/png' }))

    expect(partage.setAvatar).toHaveBeenCalledTimes(1)
  })

  it('can be removed once there is one', async () => {
    partage.removeAvatar.mockResolvedValue(undefined)
    afficher({ ...espace, avatarVersion: 7 })

    expect(await screen.findByRole('button', { name: 'Changer la photo' })).toBeInTheDocument()
    expect(document.querySelector('img')?.getAttribute('src')).toBe('/api/share/profile/avatar?v=7')
    await userEvent.click(screen.getByRole('button', { name: 'Retirer la photo' }))
    expect(partage.removeAvatar).toHaveBeenCalled()
  })
})
