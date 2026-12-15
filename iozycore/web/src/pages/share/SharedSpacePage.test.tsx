/**
 * The public page by pseudo: what a visitor reads on an open page, a closed
 * one, and an old secret link.
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { SharedSpacePage } from './SharedSpacePage'
import { getPublicProfile } from '@/common/api/share'
import { ApiError } from '@/common/api/client'
import type { SharedSpaceDto } from '@/common/types/share'

vi.mock('@/common/api/share', async (actual) => ({ ...(await actual<object>()), getPublicProfile: vi.fn() }))
const auth = vi.hoisted(() => ({ useAuth: vi.fn() }))
const amis = vi.hoisted(() => ({ getFriends: vi.fn(), addFriend: vi.fn(), removeFriend: vi.fn() }))
vi.mock('@/common/api/friends', () => amis)
vi.mock('@/common/hooks/useAuth', () => auth)

function ouvrir(adresse = '/u/camille') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[adresse]}>
        <Routes>
          <Route path="/u/:pseudo/:partie?/:nom?" element={<SharedSpacePage />} />
          <Route path="/public/share/:token" element={<SharedSpacePage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

const profil: SharedSpaceDto = {
  favorites: [{ entityId: 'nausicaa', title: 'Nausicaä', coverImageUrl: null }],
  avatarVersion: 1765400000000,
  collection: [{ label: 'Manga', items: [{ entityId: 'akira', title: 'Akira', coverImageUrl: null, editions: [], ownedVolumeCount: 4, totalVolumes: 6 }] }],
  wishlist: [{ entityId: 'pluto', title: 'Pluto', coverImageUrl: null, addedAt: '2026-11-01' }],
  memberSince: '2025-07',
  copies: 4,
  now: [{ entityId: 'elden', title: 'Elden Ring', coverImageUrl: null, date: '2025-07-03' }],
  recent: [{ entityId: 'akira', title: 'Akira', coverImageUrl: null, date: '2026-12-03' }],
  tierLists: [{ name: 'Seinen', rows: [{ rank: 'S', works: [{ entityId: 'akira', title: 'Akira', coverImageUrl: null }] }] }],
  friends: [{ pseudo: 'lea', avatarVersion: null }],
}

beforeEach(() => {
  vi.clearAllMocks()
  auth.useAuth.mockReturnValue({ compte: null })
  amis.getFriends.mockResolvedValue({ friends: [], received: [], sent: [] })
  amis.addFriend.mockResolvedValue(undefined)
})

describe('friends', () => {
  it('lists the friends, each leading to their page', async () => {
    vi.mocked(getPublicProfile).mockResolvedValue(profil)
    ouvrir()

    const liste = await screen.findByRole('region', { name: 'Amis' })
    expect(within(liste).getByRole('link', { name: /lea/ })).toHaveAttribute('href', '/u/lea')
  })

  it('lets a signed-in visitor ask to be friends', async () => {
    auth.useAuth.mockReturnValue({ compte: { id: 'u2', pseudo: 'sam', invite: false } })
    vi.mocked(getPublicProfile).mockResolvedValue(profil)
    ouvrir()

    await userEvent.click(await screen.findByRole('button', { name: 'Ajouter en ami' }))
    expect(amis.addFriend).toHaveBeenCalledWith('camille')
  })

  it('offers to accept a request already received', async () => {
    auth.useAuth.mockReturnValue({ compte: { id: 'u2', pseudo: 'sam', invite: false } })
    amis.getFriends.mockResolvedValue({ friends: [], received: [{ pseudo: 'Camille', avatarVersion: null }], sent: [] })
    vi.mocked(getPublicProfile).mockResolvedValue(profil)
    ouvrir()

    expect(await screen.findByRole('button', { name: 'Accepter' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Refuser' })).toBeInTheDocument()
  })

  it('offers nothing on one’s own page, nor without an account', async () => {
    auth.useAuth.mockReturnValue({ compte: { id: 'u1', pseudo: 'Camille', invite: false } })
    vi.mocked(getPublicProfile).mockResolvedValue(profil)
    ouvrir()

    await screen.findByRole('region', { name: 'Amis' })
    expect(screen.queryByRole('button', { name: 'Ajouter en ami' })).not.toBeInTheDocument()
    expect(amis.getFriends).not.toHaveBeenCalled()
  })
})

describe('SharedSpacePage', () => {
  it('says who it is, since when, and how much', async () => {
    vi.mocked(getPublicProfile).mockResolvedValue(profil)
    ouvrir()

    expect(await screen.findByText('1 œuvre, 4 exemplaires, depuis juillet 2025')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'camille' })).toBeInTheDocument()
    expect(document.querySelector('img')?.getAttribute('src')).toBe('/api/public/profiles/camille/avatar?v=1765400000000')
    expect(getPublicProfile).toHaveBeenCalledWith('camille')
  })

  it('opens each part from its figure, at its own address', async () => {
    vi.mocked(getPublicProfile).mockResolvedValue(profil)
    ouvrir()

    const menu = await screen.findByRole('navigation', { name: 'Parties du profil' })
    expect(within(menu).getAllByRole('link').map((a) => [a.textContent, a.getAttribute('href')])).toEqual([
      ['1 Manga', '/u/camille/collection/manga'],
      ['1 Classements', '/u/camille/classements'],
      ['1 Envies', '/u/camille/envies'],
    ])

    await userEvent.click(within(menu).getByRole('link', { name: '1 Manga' }))
    // The progress in words, never "4/6".
    expect(screen.getByText('4 tomes sur 6')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '1 Manga' })).toHaveAttribute('aria-current', 'page')
    expect(screen.queryByRole('region', { name: 'Favoris' })).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Profil' }))
    expect(screen.getByRole('region', { name: 'Favoris' })).toBeInTheDocument()
  })

  it('shows a ranking small, and whole at its address', async () => {
    vi.mocked(getPublicProfile).mockResolvedValue(profil)
    ouvrir()

    await userEvent.click(await screen.findByRole('link', { name: 'Classement Seinen' }))
    const rangS = screen.getByRole('listitem', { name: 'Rang S' })
    expect(within(rangS).getByText('Akira', { selector: '.sr-only' })).toBeInTheDocument()
  })

  it('opens the part of a link received', async () => {
    vi.mocked(getPublicProfile).mockResolvedValue(profil)
    ouvrir('/u/camille/envies')

    expect(await screen.findByRole('region', { name: 'Envies' })).toBeInTheDocument()
    expect(screen.getByText('Pluto', { selector: 'p' })).toBeInTheDocument()
  })

  it('shows the profile at an address that names nothing', async () => {
    vi.mocked(getPublicProfile).mockResolvedValue(profil)
    ouvrir('/u/camille/collection/jeu-video')

    expect(await screen.findByRole('region', { name: 'Favoris' })).toBeInTheDocument()
  })

  it('opens the page of a work from its cover, for someone signed in', async () => {
    auth.useAuth.mockReturnValue({ compte: { id: 'u2', pseudo: 'lea' } })
    vi.mocked(getPublicProfile).mockResolvedValue(profil)
    ouvrir()

    const liens = await screen.findAllByRole('link', { name: 'Akira : ouvrir la fiche' })
    for (const lien of liens) expect(lien).toHaveAttribute('href', '/entity/akira')
    expect(screen.getByRole('link', { name: 'Pluto : ouvrir la fiche' })).toHaveAttribute('href', '/entity/pluto')
  })

  it('leaves the covers still for a visitor without an account: there is no page to open', async () => {
    vi.mocked(getPublicProfile).mockResolvedValue(profil)
    ouvrir()

    await screen.findByRole('region', { name: 'Favoris' })
    expect(screen.queryByRole('link', { name: /ouvrir la fiche/ })).not.toBeInTheDocument()
  })

  it('gives a taste of each part, in order', async () => {
    vi.mocked(getPublicProfile).mockResolvedValue({ ...profil, recent: [] })
    ouvrir()

    await screen.findByRole('region', { name: 'Favoris' })
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent?.trim())).toEqual([
      'Favoris',
      'Manga 1',
      'Classements 1',
      'En ce moment',
      'Envies',
      'Amis',
    ])
  })

  it('does not repeat as the newest a collection they cover whole', async () => {
    vi.mocked(getPublicProfile).mockResolvedValue(profil)
    ouvrir()

    await screen.findByRole('region', { name: 'Favoris' })
    expect(screen.queryByRole('region', { name: 'Derniers ajouts' })).not.toBeInTheDocument()
  })

  it('shows ten favorites, and the title opens the others', async () => {
    const favorites = Array.from({ length: 11 }, (_, i) => ({ entityId: `f${i}`, title: `Favori ${i + 1}`, coverImageUrl: null }))
    vi.mocked(getPublicProfile).mockResolvedValue({ ...profil, favorites })
    ouvrir()

    const favoris = await screen.findByRole('region', { name: 'Favoris' })
    expect(within(favoris).getAllByRole('listitem')).toHaveLength(10)
    await userEvent.click(within(favoris).getByRole('link', { name: 'Favoris' }))
    expect(screen.getByText('Favori 11', { selector: 'p' })).toBeInTheDocument()
  })

  it('makes a page of a few works, without a menu that would repeat them', async () => {
    vi.mocked(getPublicProfile).mockResolvedValue({ ...profil, favorites: [], wishlist: [], tierLists: [], now: [], friends: [] })
    ouvrir()

    expect(await screen.findByRole('list', { name: 'Manga' })).toBeInTheDocument()
    expect(screen.queryByRole('navigation', { name: 'Parties du profil' })).not.toBeInTheDocument()
    expect(screen.queryByRole('heading', { level: 2 })).not.toBeInTheDocument()
  })

  it('stays neutral on a closed or unknown page', async () => {
    vi.mocked(getPublicProfile).mockRejectedValue(new ApiError(404, 'Profil introuvable'))
    ouvrir()

    expect(await screen.findByText("Ce profil n'existe pas ou n'est pas public.")).toBeInTheDocument()
    expect(screen.queryByText('camille')).not.toBeInTheDocument()
  })

  it('says an old secret link no longer works, without asking the server', async () => {
    ouvrir('/public/share/abc')

    expect(await screen.findByText("Ce lien n'existe plus.")).toBeInTheDocument()
    expect(getPublicProfile).not.toHaveBeenCalled()
  })
})
