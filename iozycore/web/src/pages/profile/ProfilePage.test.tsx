/**
 * <b>Profil is the public page (2026-12-12).</b>
 *
 * <p>The favorites first, then the collection and the wishes: what a visitor
 * of /u/pseudo sees. For its owner alone: the first gesture of an empty
 * profile, and the choice of the favorites (2026-12-15).
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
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
  listFavorites: vi.fn(),
  addFavorite: vi.fn(),
  removeFavorite: vi.fn(),
}))
vi.mock('@/common/api/share', async (actual) => ({ ...(await actual<object>()), ...partage }))

const espace: SharedSpaceDto = {
  favorites: [{ entityId: 'mononoke', title: 'Mononoke', coverImageUrl: null }],
  collection: [{ label: 'Manga', code: 'MANGA', colorKey: null, items: [{ entityId: 'akira', title: 'Akira', coverImageUrl: null, editions: [], ownedVolumeCount: 2, totalVolumes: 6 }] }],
  wishlist: [],
  memberSince: null,
  copies: 2,
  activity: [],
  newestFirst: [],
  ratings: {},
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
  partage.listFavorites.mockResolvedValue(data.favorites.map((f) => f.entityId))
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={['/profile']}>
        <Routes>
          <Route path="/profile" element={<ProfilePage />} />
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
    expect(screen.getByRole('list', { name: 'Manga' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /pseudo/i })).not.toBeInTheDocument()
  })

  it('keeps the settings elsewhere: no photo control, no visibility, no way to them', async () => {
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
  describe('the choice of the favorites', () => {
    const works = Array.from({ length: 11 }, (_, i) => ({ entityId: `o${i}`, title: `Œuvre ${i}`, coverImageUrl: null, editions: [], ownedVolumeCount: 0, totalVolumes: null }))
    const of = (n: number): SharedSpaceDto => ({
      ...espace,
      favorites: works.slice(0, n).map(({ entityId, title, coverImageUrl }) => ({ entityId, title, coverImageUrl })),
      collection: [{ label: 'Manga', code: 'MANGA', colorKey: null, items: works }],
    })

    it('puts a work in and takes one out with a tap on its cover', async () => {
      partage.addFavorite.mockResolvedValue(undefined)
      partage.removeFavorite.mockResolvedValue(undefined)
      afficher(of(2))

      await userEvent.click(await screen.findByRole('button', { name: 'Choisir mes favoris' }))
      const dialog = screen.getByRole('dialog', { name: 'Favoris' })
      expect(within(dialog).getByRole('status')).toHaveTextContent('2 / 10')

      await waitFor(() => expect(within(dialog).getByRole('button', { name: 'Œuvre 5' })).toBeEnabled())
      await userEvent.click(within(dialog).getByRole('button', { name: 'Œuvre 5' }))
      await waitFor(() => expect(partage.addFavorite).toHaveBeenCalledWith('o5', undefined))
      await userEvent.click(within(dialog).getByRole('button', { name: 'Œuvre 0' }))
      await waitFor(() => expect(partage.removeFavorite).toHaveBeenCalledWith('o0'))
    })

    it('stops at ten, and still lets one leave', async () => {
      afficher(of(10))

      await userEvent.click(await screen.findByRole('button', { name: 'Choisir mes favoris' }))
      const dialog = screen.getByRole('dialog', { name: 'Favoris' })
      await waitFor(() => expect(within(dialog).getByRole('button', { name: 'Œuvre 3' })).toBeEnabled())
      expect(within(dialog).getByRole('status')).toHaveTextContent('10 / 10')
      expect(within(dialog).getByRole('button', { name: 'Œuvre 10' })).toBeDisabled()
    })

    it('finds a work by its name, accents or not', async () => {
      afficher({ ...of(1), wishlist: [{ entityId: 'p', title: 'Pokémon', coverImageUrl: null, addedAt: '2026-11-01' }] })

      await userEvent.click(await screen.findByRole('button', { name: 'Choisir mes favoris' }))
      const dialog = screen.getByRole('dialog', { name: 'Favoris' })
      await userEvent.type(within(dialog).getByRole('searchbox'), 'pokemon')
      expect(within(dialog).getAllByRole('listitem')).toHaveLength(1)
      expect(within(dialog).getByRole('button', { name: 'Pokémon' })).toBeInTheDocument()
    })
  })
})
