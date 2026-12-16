/** The wall of the home page: who did what, read from the tile; and whose activity is open. */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ActivityTileDto } from '@/common/types/share'
import { MurActivite } from './MurActivite'
import { friendColors, isFull, layWall } from './mur'

const amis = vi.hoisted(() => ({ getFriends: vi.fn(), getFriendsActivity: vi.fn(), addFriend: vi.fn(), removeFriend: vi.fn() }))
vi.mock('@/common/api/friends', () => amis)
const partage = vi.hoisted(() => ({ getActivitySharing: vi.fn(), publicAvatarAddress: () => null }))
vi.mock('@/common/api/share', () => partage)

function tile(over: Partial<ActivityTileDto> = {}): ActivityTileDto {
  return {
    who: { pseudo: 'lea', avatarVersion: null },
    mine: false,
    entityId: 'e1',
    title: 'Berserk',
    coverImageUrl: null,
    kind: 'ADDED',
    rating: null,
    comment: null,
    day: '2026-12-14',
    ...over,
  }
}

function afficher(actif = true, amis = false) {
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter>
        <MurActivite actif={actif} amis={amis} total={2} repli={amis ? null : <p>Les dernières jaquettes</p>} />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

// The year is said only when it is not this one.
afterEach(() => vi.useRealTimers())
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-16T12:00:00Z') })
  vi.clearAllMocks()
  amis.getFriends.mockResolvedValue({ friends: [{ pseudo: 'lea', avatarVersion: null }], received: [], sent: [] })
  partage.getActivitySharing.mockResolvedValue({ shared: false })
})

describe('the wall', () => {
  it('keeps mine and the one of my friends apart, and says whether mine is open to them', async () => {
    amis.getFriendsActivity.mockResolvedValue([
      tile({ entityId: 'e2', title: 'Pluto', kind: 'FINISHED', rating: 9 }),
      tile({ who: { pseudo: 'romain', avatarVersion: null }, mine: true, day: '2026-12-01' }),
    ])
    const { unmount } = afficher()
    expect(await screen.findByRole('link', { name: 'Berserk, ajouté à la collection par toi, 1 décembre' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Ta collection' })).toBeInTheDocument()
    expect(screen.getByText('2 objets')).toBeInTheDocument()
    expect(screen.queryByText('Les dernières jaquettes')).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Pluto/ })).not.toBeInTheDocument()
    expect(await screen.findByRole('link', { name: 'Mon activité : juste moi' })).toHaveAttribute('href', '/settings')
    unmount()

    afficher(true, true)
    expect(await screen.findByRole('heading', { name: 'Chez tes amis' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Pluto, terminé par lea, 9 sur 10, 14 décembre' })).toHaveAttribute('href', '/entity/e2')
    expect(screen.getAllByRole('link')).toHaveLength(1)
    // On hover: who, what and when, in words.
    expect(screen.getByText('lea')).toBeInTheDocument()
    expect(screen.getByText('Terminé le 14 décembre')).toBeInTheDocument()
  })

  it('says the year of an old piece of news, and a comment without a rating', async () => {
    amis.getFriendsActivity.mockResolvedValue([tile({ kind: 'RATED', comment: 'Dingue', day: '2019-03-02' })])
    afficher(true, true)
    expect(await screen.findByText('Commenté le 2 mars 2019')).toBeInTheDocument()
  })

  it('shows the comment a friend opened', async () => {
    amis.getFriendsActivity.mockResolvedValue([
      tile({ entityId: 'big', title: 'Pluto', kind: 'RATED', rating: 9, comment: 'Dingue' }),
      ...Array.from({ length: 12 }, (_, i) => tile({ entityId: `${i}` })),
    ])
    afficher(true, true)
    expect(await screen.findByText('Dingue')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Pluto, noté par lea, 9 sur 10, « Dingue », 14 décembre' })).toBeInTheDocument()
  })

  it('is mine alone without a friend, with nothing to open', async () => {
    amis.getFriends.mockResolvedValue({ friends: [], received: [], sent: [] })
    amis.getFriendsActivity.mockResolvedValue([tile({ mine: true })])
    afficher()

    expect(await screen.findByRole('link', { name: /^Berserk/ })).toBeInTheDocument()
    expect(partage.getActivitySharing).not.toHaveBeenCalled()
  })

  it('shows my last covers while nothing happened, and says when it could not be read', async () => {
    amis.getFriendsActivity.mockResolvedValue([])
    const { unmount } = afficher()
    expect(await screen.findByText('Les dernières jaquettes')).toBeInTheDocument()
    unmount()

    const friends = afficher(true, true)
    await vi.waitFor(() => expect(amis.getFriendsActivity).toHaveBeenCalledTimes(2))
    expect(screen.queryByRole('region')).not.toBeInTheDocument()
    friends.unmount()

    amis.getFriendsActivity.mockRejectedValue(new Error('503'))
    afficher()
    expect(await screen.findByRole('status')).toHaveTextContent('L’activité n’a pas pu être chargée.')
    expect(screen.getByText('Les dernières jaquettes')).toBeInTheDocument()
  })

  it('is not asked for by a visit account', () => {
    afficher(false)
    expect(screen.getByText('Les dernières jaquettes')).toBeInTheDocument()
    expect(amis.getFriendsActivity).not.toHaveBeenCalled()
  })
})

describe('the faces', () => {
  it('have one colour per friend, and mine is left to the accent', () => {
    const who = (pseudo: string, mine = false) => tile({ who: { pseudo, avatarVersion: null }, mine })
    const colors = friendColors([who('sam'), who('lea'), who('sam'), who('romain', true)])
    expect([...colors.keys()]).toEqual(['lea', 'sam'])
    expect(new Set(colors.values()).size).toBe(2)
  })
})

describe('the rows', () => {
  /** "F" a finished work, "a" an added one, the newest first. */
  const wall = (letters: string) => [...letters].map((c, i) => tile({ entityId: `${i}`, kind: c === 'F' ? 'FINISHED' : 'ADDED' }))
  /** What is kept: "B" a big tile, "s" a small one. */
  const laid = (letters: string) => layWall(wall(letters)).map(({ big }) => (big ? 'B' : 's')).join('')

  it('are whole, a finished work big when its two rows can be filled', () => {
    expect(laid('aaaaa')).toBe('sssss')
    expect(laid('a'.repeat(13))).toBe('s'.repeat(8))
    expect(laid('F' + 'a'.repeat(12))).toBe('B' + 's'.repeat(12))
    // Not enough neighbours for one big tile, or for three: smaller, never a hole.
    expect(laid('Faaaa')).toBe('sssss')
    expect(laid('FF')).toBe('ss')
    expect(laid('FaaaFaaaFaaa')).toBe('BBssssssss')
  })

  it('give the room to comments before finished works, and to two at most', () => {
    const tiles = wall('FFFFF' + 'a'.repeat(15))
    tiles[10] = tile({ entityId: 'said', comment: 'Dingue' })
    const bigs = layWall(tiles).filter(({ big }) => big).map(({ tile: t }) => t.entityId)
    expect(bigs).toContain('said')
    expect(bigs.length).toBeLessThanOrEqual(2)
  })

  it('never push a comment out for a big tile', () => {
    for (const letters of ['FFFF' + 'a'.repeat(11), 'FFF' + 'a'.repeat(9)]) {
      const said = tile({ entityId: 'said', comment: 'Dingue' })
      expect(layWall([...wall(letters), said, ...wall('aaa')].slice(0, 16)).map(({ tile: t }) => t)).toContain(said)
    }
  })

  it('have no hole on either screen, wherever the finished works fall', () => {
    for (let seed = 1; seed < 400; seed++) {
      const letters = Array.from({ length: 8 + (seed % 25) }, (_, i) => ((seed * 31 + i * i * 7 + i * seed) % 6 === 0 ? 'F' : 'a')).join('')
      const kept = layWall(wall(letters))
      expect([letters, isFull(kept, 8), isFull(kept, 4), kept.length >= 4]).toEqual([letters, true, true, true])
    }
  })

  it('are read like the browser places them', () => {
    const places = (letters: string) => [...letters].map((c) => ({ tile: tile(), big: c === 'B' }))
    expect(isFull(places('Bssss'), 8)).toBe(false)
    expect(isFull(places('BB'), 4)).toBe(true)
    expect(isFull(places('BB'), 8)).toBe(false)
    expect(isFull(places('sBss'), 4)).toBe(false)
  })
})
