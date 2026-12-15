/**
 * <b>Profil is the public page as anyone sees it (2026-12-12).</b>
 *
 * <p>The favorites first, then the collection and the wishes: what a visitor
 * of /u/pseudo sees, and nothing for its owner alone.
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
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
  favorites: [{ entityId: 'mononoke', title: 'Mononoke', coverImageUrl: null }],
  collection: [{ label: 'Manga', items: [{ entityId: 'akira', title: 'Akira', coverImageUrl: null, editions: [], ownedVolumeCount: 2, totalVolumes: 6 }] }],
  wishlist: [],
  memberSince: null,
  copies: 2,
  now: [],
  recent: [],
  tierLists: [],
  friends: [],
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
      <MemoryRouter initialEntries={['/profile']}>
        <Routes>
          <Route path="/profile/:partie?/:nom?" element={<ProfilePage />} />
        </Routes>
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
    expect(screen.getByRole('link', { name: 'Manga 1' })).toHaveAttribute('href', '/profile/collection/manga')
    expect(screen.queryByRole('button', { name: /pseudo/i })).not.toBeInTheDocument()
  })

  it('shows nothing for its owner alone: no photo control, no visibility, no way to the settings', async () => {
    afficher(espace, false)

    await screen.findByRole('heading', { name: /^Favoris/ })
    expect(screen.queryByRole('button', { name: /photo/ })).not.toBeInTheDocument()
    expect(screen.queryByText(/personne d’autre/)).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Réglages' })).not.toBeInTheDocument()
    expect(screen.queryByText(/l’étoile de sa fiche/)).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Ajouter une œuvre' })).not.toBeInTheDocument()
  })

  it('offers the first gesture when it is empty', async () => {
    afficher({ ...espace, favorites: [], collection: [], copies: 0, memberSince: '2026-12' })

    expect(await screen.findByRole('link', { name: 'Ajouter une œuvre' })).toHaveAttribute('href', '/add')
    expect(screen.getByText('depuis décembre 2026')).toBeInTheDocument()
    expect(screen.queryByText(/0 /)).not.toBeInTheDocument()
  })

  it('opens the page of a work from its cover', async () => {
    afficher()

    const liens = await screen.findAllByRole('link', { name: 'Akira : ouvrir la fiche' })
    for (const lien of liens) expect(lien).toHaveAttribute('href', '/entity/akira')
  })
})
