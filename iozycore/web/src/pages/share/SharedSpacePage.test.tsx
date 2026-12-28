/**
 * The public page by pseudo: what a visitor reads on an open page, a closed
 * one, and an old secret link.
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, type MemoryRouterProps } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { SharedSpacePage } from './SharedSpacePage'
import { getPublicProfile } from '@/common/api/share'
import { ApiError } from '@/common/api/client'
import { ToastContext } from '@/common/lib/toast'
import type { SharedSpaceDto } from '@/common/types/share'

vi.mock('@/common/api/share', async (actual) => ({ ...(await actual<object>()), getPublicProfile: vi.fn() }))
const auth = vi.hoisted(() => ({ useAuth: vi.fn() }))
const amis = vi.hoisted(() => ({ getFriends: vi.fn(), addFriend: vi.fn(), removeFriend: vi.fn(), listFriendGifts: vi.fn(), setGift: vi.fn() }))
vi.mock('@/common/api/friends', () => amis)
vi.mock('@/common/hooks/useAuth', () => auth)

const messages: string[] = []

type InitialEntry = NonNullable<MemoryRouterProps['initialEntries']>[number]

function ouvrir(adresse: InitialEntry = '/u/camille') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <ToastContext.Provider value={(message) => messages.push(message)}>
      <MemoryRouter initialEntries={[adresse]}>
        <Routes>
          <Route path="/u/:pseudo" element={<SharedSpacePage />} />
          <Route path="/public/share/:token" element={<SharedSpacePage />} />
        </Routes>
      </MemoryRouter>
      </ToastContext.Provider>
    </QueryClientProvider>,
  )
}

const profil: SharedSpaceDto = {
  favorites: [{ entityId: 'nausicaa', title: 'Nausicaä', coverImageUrl: null }],
  avatarVersion: 1765400000000,
  collection: [{ label: 'Manga', code: 'MANGA', colorKey: null, items: [{ entityId: 'akira', title: 'Akira', coverImageUrl: null, editions: [], ownedVolumeCount: 4, totalVolumes: 6 }] }],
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
  messages.length = 0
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

describe('a friend whose page is closed', () => {
  beforeEach(() => {
    auth.useAuth.mockReturnValue({ compte: { id: 'u2', pseudo: 'sam', invite: false } })
    vi.mocked(getPublicProfile).mockRejectedValue(new ApiError(404, 'Introuvable'))
  })

  it('can still be removed', async () => {
    amis.getFriends.mockResolvedValue({ friends: [{ pseudo: 'Camille', avatarVersion: null }], received: [], sent: [] })
    ouvrir()

    expect(await screen.findByRole('button', { name: 'Retirer de mes amis' })).toBeInTheDocument()
  })

  it('offers nothing to someone who is not linked: the page does not say the account exists', async () => {
    ouvrir()

    await screen.findByText("Ce profil n'existe pas ou n'est pas public.")
    await vi.waitFor(() => expect(amis.getFriends).toHaveBeenCalled())
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })
})

describe('gifts', () => {
  const gift = { wishId: 'w1', entityId: 'pluto', label: null, giver: null, mine: false }
  async function openWishes() {
    vi.mocked(getPublicProfile).mockResolvedValue(profil)
    ouvrir()
    await userEvent.click(await screen.findByRole('button', { name: '1 Envies' }))
  }

  it('lets a friend give a wish, then take it back', async () => {
    auth.useAuth.mockReturnValue({ compte: { id: 'u2', pseudo: 'sam', invite: false } })
    amis.getFriends.mockResolvedValue({ friends: [{ pseudo: 'Camille', avatarVersion: null }], received: [], sent: [] })
    amis.listFriendGifts.mockResolvedValueOnce([gift]).mockResolvedValue([{ ...gift, giver: { pseudo: 'sam', avatarVersion: null }, mine: true }])
    amis.setGift.mockResolvedValue(undefined)
    await openWishes()

    await userEvent.click(await screen.findByRole('button', { name: 'Je l’offre', pressed: false }))
    expect(amis.setGift).toHaveBeenLastCalledWith('camille', 'w1', true)
    await userEvent.click(await screen.findByRole('button', { name: 'Je l’offre', pressed: true }))
    expect(amis.setGift).toHaveBeenLastCalledWith('camille', 'w1', false)
  })

  it('says why when the wish has just left the list', async () => {
    auth.useAuth.mockReturnValue({ compte: { id: 'u2', pseudo: 'sam', invite: false } })
    amis.getFriends.mockResolvedValue({ friends: [{ pseudo: 'camille', avatarVersion: null }], received: [], sent: [] })
    amis.listFriendGifts.mockResolvedValueOnce([gift]).mockResolvedValue([])
    amis.setGift.mockRejectedValue(new ApiError(404, 'Cette envie n’est plus dans sa liste.'))
    await openWishes()

    await userEvent.click(await screen.findByRole('button', { name: 'Je l’offre' }))

    await vi.waitFor(() => expect(messages).toEqual(['Cette envie n’est plus dans sa liste.']))
  })

  it('says which volume another friend gives, without a button', async () => {
    auth.useAuth.mockReturnValue({ compte: { id: 'u2', pseudo: 'sam', invite: false } })
    amis.getFriends.mockResolvedValue({ friends: [{ pseudo: 'camille', avatarVersion: null }], received: [], sent: [] })
    amis.listFriendGifts.mockResolvedValue([
      { ...gift, label: 'Tome 2', giver: { pseudo: 'lea', avatarVersion: null } },
      { ...gift, wishId: 'w2', label: 'Tome 10 — Ki-oon' },
    ])
    await openWishes()

    expect(await screen.findByText('par lea')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'J’offre : Tome 10 — Ki-oon' })).toHaveTextContent('Tome 10Ki-oon')
    expect(screen.getByText('Tome 2')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Tome 2/ })).not.toBeInTheDocument()
  })

  it('shows nothing of it to the owner of the page, nor to someone who is not a friend', async () => {
    for (const pseudo of ['camille', 'sam']) {
      auth.useAuth.mockReturnValue({ compte: { id: 'u1', pseudo, invite: false } })
      await openWishes()
      expect(screen.queryByRole('button', { name: /offre/ })).not.toBeInTheDocument()
      cleanup()
    }
    expect(amis.listFriendGifts).not.toHaveBeenCalled()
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

  it('opens each part in place from its figure, and "Tout" brings the page back', async () => {
    vi.mocked(getPublicProfile).mockResolvedValue(profil)
    ouvrir()

    const menu = await screen.findByRole('group', { name: 'Parties du profil' })
    expect(within(menu).getAllByRole('button').map((b) => b.textContent)).toEqual(['1 Tout', '1 Manga', '1 Envies', '1 Classements'])
    expect(within(menu).getByRole('button', { name: '1 Tout' })).toHaveAttribute('aria-pressed', 'true')

    await userEvent.click(within(menu).getByRole('button', { name: '1 Manga' }))
    // The progress in words, never "4/6".
    expect(screen.getByText('4 tomes sur 6')).toBeInTheDocument()
    expect(within(menu).getByRole('button', { name: '1 Manga' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.queryByRole('region', { name: 'Favoris' })).not.toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Envies' })).not.toBeInTheDocument()

    await userEvent.click(within(menu).getByRole('button', { name: '1 Tout' }))
    expect(screen.getByRole('region', { name: 'Favoris' })).toBeInTheDocument()
    expect(screen.queryByText('4 tomes sur 6')).not.toBeInTheDocument()
  })

  it('keeps each category with its own works, the fullest first', async () => {
    const serie = profil.collection[0].items[0]
    const timbres = ['Marianne', 'Cérès'].map((title) => ({ ...serie, entityId: title, title }))
    vi.mocked(getPublicProfile).mockResolvedValue({
      ...profil,
      collection: [...profil.collection, { label: 'Timbres', code: 'TIMBRES', colorKey: 'violet', items: timbres }],
    })
    ouvrir()

    const menu = await screen.findByRole('group', { name: 'Parties du profil' })
    expect(within(menu).getAllByRole('button').slice(0, 3).map((b) => b.textContent)).toEqual(['3 Tout', '2 Timbres', '1 Manga'])
    await userEvent.click(within(menu).getByRole('button', { name: '2 Timbres' }))
    expect(screen.getByText('Cérès', { selector: 'p' })).toBeInTheDocument()
    expect(screen.queryByText(serie.title, { selector: 'p' })).not.toBeInTheDocument()
  })

  it('opens a small category from the index of the others, and the menu says where it is', async () => {
    const serie = profil.collection[0].items[0]
    const collection = Array.from({ length: 8 }, (_, i) => ({
      label: `Catégorie ${i}`,
      code: `C${i}`,
      colorKey: null,
      items: Array.from({ length: 8 - i }, (_, k) => ({ ...serie, entityId: `${i}-${k}`, title: `Pièce ${i}-${k}` })),
    }))
    vi.mocked(getPublicProfile).mockResolvedValue({ ...profil, collection })
    ouvrir()

    const others = await screen.findByRole('region', { name: 'Autres catégories' })
    expect(within(others).getAllByRole('listitem')).toHaveLength(3)
    await userEvent.click(within(others).getByRole('button', { name: 'Catégorie 7 1' }))

    expect(screen.getByText('Pièce 7-0', { selector: 'p' })).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Autres catégories' })).not.toBeInTheDocument()
    const menu = screen.getByRole('group', { name: 'Parties du profil' })
    expect(within(menu).getByRole('button', { pressed: true })).toHaveTextContent('Autres catégories')
    // The clicked line is gone: the keyboard goes on from the panel it opened.
    expect(screen.getByRole('button', { name: 'Catégorie 7 1', expanded: true })).toHaveFocus()
  })

  it('opens and closes a part from its own title', async () => {
    vi.mocked(getPublicProfile).mockResolvedValue(profil)
    ouvrir()

    const envies = await screen.findByRole('region', { name: 'Envies' })
    await userEvent.click(within(envies).getByRole('button', { name: 'Envies 1' }))
    expect(screen.getByText('Pluto', { selector: 'p' })).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Manga' })).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Envies 1', expanded: true }))
    expect(screen.getByRole('region', { name: 'Manga' })).toBeInTheDocument()
  })

  it('shows the rankings small, and the chosen one whole', async () => {
    vi.mocked(getPublicProfile).mockResolvedValue({
      ...profil,
      tierLists: [...profil.tierLists, { name: 'Jeux', rows: [{ rank: 'A', works: [{ entityId: 'elden', title: 'Elden Ring', coverImageUrl: null }] }] }],
    })
    ouvrir()

    await userEvent.click(await screen.findByRole('button', { name: 'Classement Jeux' }))
    expect(within(screen.getByRole('listitem', { name: 'Rang A' })).getByText('Elden Ring', { selector: '.sr-only' })).toBeInTheDocument()

    await userEvent.click(within(screen.getByRole('group', { name: 'Classements' })).getByRole('button', { name: 'Seinen' }))
    expect(screen.getByRole('listitem', { name: 'Rang S' })).toBeInTheDocument()
    expect(screen.queryByRole('listitem', { name: 'Rang A' })).not.toBeInTheDocument()
  })

  it('finds the open part again when one comes back from a work', async () => {
    vi.mocked(getPublicProfile).mockResolvedValue(profil)
    ouvrir({ pathname: '/u/camille', state: { profil: { key: 'envies', ranking: 0 } } })

    expect(await screen.findByText('Pluto', { selector: 'p' })).toBeInTheDocument()
  })

  it('shows everything when the part kept open is gone', async () => {
    vi.mocked(getPublicProfile).mockResolvedValue({ ...profil, wishlist: [] })
    ouvrir({ pathname: '/u/camille', state: { profil: { key: 'envies', ranking: 0 } } })

    expect(await screen.findByRole('region', { name: 'Favoris' })).toBeInTheDocument()
  })

  it('never offers a visitor to choose the favorites', async () => {
    vi.mocked(getPublicProfile).mockResolvedValue(profil)
    ouvrir()

    await screen.findByRole('region', { name: 'Favoris' })
    expect(screen.queryByRole('button', { name: 'Choisir mes favoris' })).not.toBeInTheDocument()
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
      'Envies 1',
      'Classements 1',
      'En ce moment',
      'Amis',
    ])
  })

  it('does not repeat as the newest a collection they cover whole', async () => {
    vi.mocked(getPublicProfile).mockResolvedValue(profil)
    ouvrir()

    await screen.findByRole('region', { name: 'Favoris' })
    expect(screen.queryByRole('region', { name: 'Derniers ajouts' })).not.toBeInTheDocument()
  })

  it('makes a page of a few works, without a menu that would repeat them', async () => {
    vi.mocked(getPublicProfile).mockResolvedValue({ ...profil, favorites: [], wishlist: [], tierLists: [], now: [], friends: [] })
    ouvrir()

    expect(await screen.findByRole('list', { name: 'Manga' })).toBeInTheDocument()
    expect(screen.queryByRole('group', { name: 'Parties du profil' })).not.toBeInTheDocument()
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
