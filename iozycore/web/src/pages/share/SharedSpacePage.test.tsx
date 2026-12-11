/**
 * The public page by pseudo: what a visitor reads on an open page, a closed
 * one, and an old secret link.
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { SharedSpacePage } from './SharedSpacePage'
import { getPublicProfile } from '@/common/api/share'
import { ApiError } from '@/common/api/client'
import type { SharedSpaceDto } from '@/common/types/share'

vi.mock('@/common/api/share', async (actual) => ({ ...(await actual<object>()), getPublicProfile: vi.fn() }))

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
  favorites: [{ title: 'Nausicaä', coverImageUrl: null }],
  avatarVersion: 1765400000000,
  collection: [{ label: 'Manga', items: [{ title: 'Akira', coverImageUrl: null, editions: [], ownedVolumeCount: 4, totalVolumes: 6 }] }],
  wishlist: [{ title: 'Pluto', coverImageUrl: null, addedAt: '2026-11-01' }],
}

beforeEach(() => vi.clearAllMocks())

describe('SharedSpacePage', () => {
  it('shows everything on one page, in order: favorites, categories, wishes', async () => {
    vi.mocked(getPublicProfile).mockResolvedValue(profil)
    ouvrir()

    // The progress in words, never "4/6".
    expect(await screen.findByText('4 tomes sur 6')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'camille' })).toBeInTheDocument()
    expect(document.querySelector('img')?.getAttribute('src')).toBe('/api/public/profiles/camille/avatar?v=1765400000000')
    expect(getPublicProfile).toHaveBeenCalledWith('camille')
    // No tab to find: the wishes are on the page with the rest.
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual([
      'Favoris · 1 œuvre',
      'Manga · 1 œuvre',
      'Envies · 1 œuvre',
    ])
    expect(screen.getAllByText('Pluto').length).toBeGreaterThan(0)
    // The contents leads to each part.
    const sommaire = screen.getByRole('navigation', { name: 'Sommaire du profil' })
    expect(within(sommaire).getAllByRole('button').map((b) => b.textContent)).toEqual(['Favoris1', 'Manga1', 'Envies1'])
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
