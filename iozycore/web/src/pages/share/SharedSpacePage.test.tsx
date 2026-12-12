/**
 * The public page by pseudo: what a visitor reads on an open page, a closed
 * one, and an old secret link.
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { SharedSpacePage } from './SharedSpacePage'
import { getPublicProfile } from '@/common/api/share'
import { ApiError } from '@/common/api/client'
import type { SharedSpaceDto } from '@/common/types/share'

vi.mock('@/common/api/share', async (actual) => ({ ...(await actual<object>()), getPublicProfile: vi.fn() }))
const auth = vi.hoisted(() => ({ useAuth: vi.fn() }))
vi.mock('@/common/hooks/useAuth', () => auth)

function ouvrir(adresse = '/u/camille') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[adresse]}>
        <Routes>
          <Route path="/u/:pseudo" element={<SharedSpacePage />} />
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
}

beforeEach(() => {
  vi.clearAllMocks()
  auth.useAuth.mockReturnValue({ compte: null })
})

describe('SharedSpacePage', () => {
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

    expect(await screen.findByText('4 tomes sur 6')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /ouvrir la fiche/ })).not.toBeInTheDocument()
  })

  it('reads like a journal: the favorite on the front page, the figures, then each category and the wishes', async () => {
    vi.mocked(getPublicProfile).mockResolvedValue(profil)
    ouvrir()

    // The progress in words, never "4/6".
    expect(await screen.findByText('4 tomes sur 6')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'camille' })).toBeInTheDocument()
    expect(document.querySelector('img')?.getAttribute('src')).toBe('/api/public/profiles/camille/avatar?v=1765400000000')
    expect(getPublicProfile).toHaveBeenCalledWith('camille')
    // No tab to find: the wishes are on the page with the rest.
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual([
      'Favoris',
      'Les plus avancées',
      'Manga',
      'Envies',
    ])
    expect(screen.getByText('Nausicaä', { selector: 'p' })).toBeInTheDocument()
    expect(screen.getByText('67 %')).toBeInTheDocument()
    expect(screen.getAllByText('Pluto').length).toBeGreaterThan(0)
  })

  it('without a favorite, leaves no empty front page: the figures come first', async () => {
    vi.mocked(getPublicProfile).mockResolvedValue({ ...profil, favorites: [] })
    ouvrir()

    expect(await screen.findByText('67 %')).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Favoris' })).not.toBeInTheDocument()
    expect(screen.queryByText(/favori/i)).not.toBeInTheDocument()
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
