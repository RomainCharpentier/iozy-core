/**
 * The public page by pseudo: what a visitor reads on an open page, a closed
 * one, and an old secret link.
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, type MemoryRouterProps } from 'react-router-dom'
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

type InitialEntry = NonNullable<MemoryRouterProps['initialEntries']>[number]

function ouvrir(adresse: InitialEntry = '/u/camille') {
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
  collection: [{ label: 'Manga', code: 'MANGA', colorKey: null, items: [{ entityId: 'akira', title: 'Akira', coverImageUrl: null, editions: [], ownedVolumeCount: 4, totalVolumes: 6 }] }],
  wishlist: [{ entityId: 'pluto', title: 'Pluto', coverImageUrl: null, addedAt: '2026-11-01' }],
  memberSince: '2025-07',
  copies: 4,
  activity: [{ entityId: 'elden', title: 'Elden Ring', coverImageUrl: null, kind: 'STARTED', rating: null, comment: null, day: '2025-07-03' }],
  newestFirst: ['akira'],
  ratings: {},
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
    expect(within(liste).getByRole('heading', { name: '1 ami' })).toBeInTheDocument()
    expect(within(liste).getByText('lea')).toBeInTheDocument()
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

describe('SharedSpacePage', () => {
  it('says who it is, since when, and how much', async () => {
    vi.mocked(getPublicProfile).mockResolvedValue(profil)
    ouvrir()

    expect(await screen.findByText('4 exemplaires, depuis juillet 2025')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'camille' })).toBeInTheDocument()
    expect(document.querySelector('img')?.getAttribute('src')).toBe('/api/public/profiles/camille/avatar?v=1765400000000')
    expect(getPublicProfile).toHaveBeenCalledWith('camille')
  })

  it('shows the works of each figure in place, below the same person', async () => {
    vi.mocked(getPublicProfile).mockResolvedValue(profil)
    ouvrir()

    const menu = await screen.findByRole('group', { name: 'Parties du profil' })
    expect(within(menu).getAllByRole('button').map((b) => b.textContent)).toEqual(['1 Collection', '1 Manga', '1 Envies'])
    expect(within(menu).getByRole('button', { name: '1 Collection' })).toHaveAttribute('aria-pressed', 'true')
    // The progress in words, never "4/6".
    expect(screen.getByText('4 tomes sur 6')).toBeInTheDocument()

    await userEvent.click(within(menu).getByRole('button', { name: '1 Envies' }))
    expect(within(screen.getByRole('region', { name: 'Envies' })).getByText('Pluto', { selector: 'p' })).toBeInTheDocument()
    expect(within(menu).getByRole('button', { name: '1 Envies' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.queryByRole('region', { name: 'Collection' })).not.toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Favoris' })).toBeInTheDocument()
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
    expect(within(menu).getAllByRole('button').slice(0, 3).map((b) => b.textContent)).toEqual(['3 Collection', '2 Timbres', '1 Manga'])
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

    await userEvent.click(await screen.findByRole('button', { name: /Autres catégories/ }))
    const others = screen.getByRole('region', { name: 'Autres catégories' })
    expect(within(others).getAllByRole('listitem')).toHaveLength(3)
    await userEvent.click(within(others).getByRole('button', { name: 'Catégorie 7 1' }))

    expect(screen.getByText('Pièce 7-0', { selector: 'p' })).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Autres catégories' })).not.toBeInTheDocument()
    const menu = screen.getByRole('group', { name: 'Parties du profil' })
    expect(within(menu).getByRole('button', { pressed: true })).toHaveTextContent('Autres catégories')
    // The clicked line is gone: the keyboard goes on from the panel it opened.
    expect(screen.getByRole('button', { name: 'Catégorie 7', expanded: true })).toHaveFocus()
  })

  it('sorts by rating when the ratings are shown, and says each one', async () => {
    const serie = profil.collection[0].items[0]
    const items = ['Akira', 'Blame', 'Cobra'].map((title) => ({ ...serie, entityId: title, title }))
    vi.mocked(getPublicProfile).mockResolvedValue({
      ...profil,
      collection: [{ ...profil.collection[0], items }],
      ratings: { Blame: 9, Cobra: 7 },
    })
    ouvrir()

    const order = () => within(screen.getByRole('list', { name: 'Collection' })).getAllByRole('listitem').map((li) => li.querySelector('p')?.textContent)
    const tris = await screen.findByRole('group', { name: 'Trier' })
    expect(within(tris).getByRole('button', { name: 'Note' })).toHaveAttribute('aria-pressed', 'true')
    expect(order()).toEqual(['Blame', 'Cobra', 'Akira'])
    expect(screen.getByText('Noté', { exact: false, selector: 'li:first-child .sr-only' })).toBeInTheDocument()

    await userEvent.click(within(tris).getByRole('button', { name: 'Titre' }))
    expect(order()).toEqual(['Akira', 'Blame', 'Cobra'])
  })

  it('orders the works by a list of the owner, letter by letter', async () => {
    const serie = profil.collection[0].items[0]
    vi.mocked(getPublicProfile).mockResolvedValue({
      ...profil,
      collection: [{ ...profil.collection[0], items: [serie, { ...serie, entityId: 'blame', title: 'Blame' }] }],
    })
    ouvrir()

    await userEvent.click(await screen.findByRole('button', { name: 'Seinen' }))
    expect(within(screen.getByRole('listitem', { name: 'Rang S' })).getByText('Akira', { selector: '.sr-only' })).toBeInTheDocument()
  })

  it('says what the account did, with the rating and the words when they came', async () => {
    vi.mocked(getPublicProfile).mockResolvedValue({
      ...profil,
      activity: [{ entityId: 'pluto', title: 'Pluto', coverImageUrl: null, kind: 'RATED', rating: 9, comment: 'À relire.', day: '2025-11-01' }, ...profil.activity],
    })
    ouvrir()

    const [note, debut] = within(await screen.findByRole('region', { name: 'Activité' })).getAllByRole('listitem')
    expect(note).toHaveTextContent('A noté Pluto 1 nov. 2025À relire. Noté 9')
    expect(debut).toHaveTextContent('A commencé Elden Ring 3 juil. 2025')
  })

  it('shows a first page of a large collection, then all of it', async () => {
    const serie = profil.collection[0].items[0]
    const items = Array.from({ length: 80 }, (_, i) => ({ ...serie, entityId: `o${i}`, title: `Œuvre ${i}` }))
    vi.mocked(getPublicProfile).mockResolvedValue({ ...profil, collection: [{ ...profil.collection[0], items }] })
    ouvrir()

    const liste = await screen.findByRole('list', { name: 'Collection' })
    expect(within(liste).getAllByRole('listitem')).toHaveLength(30)
    await userEvent.click(screen.getByRole('button', { name: 'Voir les 80' }))
    expect(within(liste).getAllByRole('listitem')).toHaveLength(80)
  })

  it('finds the open part again when one comes back from a work', async () => {
    vi.mocked(getPublicProfile).mockResolvedValue(profil)
    ouvrir({ pathname: '/u/camille', state: { profil: { key: 'envies', sort: '' } } })

    expect(await screen.findByText('Pluto', { selector: 'p' })).toBeInTheDocument()
  })

  it('shows everything when the part kept open is gone', async () => {
    vi.mocked(getPublicProfile).mockResolvedValue({ ...profil, wishlist: [] })
    ouvrir({ pathname: '/u/camille', state: { profil: { key: 'envies', sort: '' } } })

    expect(await screen.findByRole('list', { name: 'Manga' })).toBeInTheDocument()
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
  })

  it('leaves the covers still for a visitor without an account: there is no page to open', async () => {
    vi.mocked(getPublicProfile).mockResolvedValue(profil)
    ouvrir()

    await screen.findByRole('region', { name: 'Favoris' })
    expect(screen.queryByRole('link', { name: /ouvrir la fiche/ })).not.toBeInTheDocument()
  })

  it('makes a page of a few works, without a menu that would repeat them', async () => {
    vi.mocked(getPublicProfile).mockResolvedValue({ ...profil, favorites: [], wishlist: [], tierLists: [], activity: [], friends: [] })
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
