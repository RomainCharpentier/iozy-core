/**
 * The friend requests on the home page: shown only while one waits, answered
 * in one gesture.
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DemandesAmis } from './DemandesAmis'

const amis = vi.hoisted(() => ({ getFriends: vi.fn(), addFriend: vi.fn(), removeFriend: vi.fn() }))
vi.mock('@/common/api/friends', () => amis)

function afficher(actif = true) {
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter>
        <DemandesAmis actif={actif} />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  amis.addFriend.mockResolvedValue(undefined)
  amis.removeFriend.mockResolvedValue(undefined)
})

describe('the friend requests', () => {
  it('can be accepted or refused, each from its line', async () => {
    amis.getFriends.mockResolvedValue({ friends: [], received: [{ pseudo: 'lea', avatarVersion: null }], sent: [] })
    afficher()

    expect(await screen.findByRole('link', { name: /lea/ })).toHaveAttribute('href', '/u/lea')
    await userEvent.click(screen.getByRole('button', { name: 'Accepter' }))
    expect(amis.addFriend).toHaveBeenCalledWith('lea')
    await userEvent.click(screen.getByRole('button', { name: 'Refuser' }))
    expect(amis.removeFriend).toHaveBeenCalledWith('lea')
  })

  it('forget a failed answer once another one is saved', async () => {
    amis.getFriends.mockResolvedValue({ friends: [], received: [{ pseudo: 'lea', avatarVersion: null }], sent: [] })
    afficher()

    for (const [failing, failed, saved] of [
      [amis.addFriend, 'Accepter', 'Refuser'],
      [amis.removeFriend, 'Refuser', 'Accepter'],
    ] as const) {
      failing.mockRejectedValueOnce(new Error('503'))
      await userEvent.click(await screen.findByRole('button', { name: failed }))
      expect(await screen.findByRole('alert')).toBeInTheDocument()
      await userEvent.click(screen.getByRole('button', { name: saved }))
      await vi.waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument())
    }
  })

  it('show nothing while none waits, nor a request sent', async () => {
    amis.getFriends.mockResolvedValue({ friends: [], received: [], sent: [{ pseudo: 'sam', avatarVersion: null }] })
    afficher()

    await vi.waitFor(() => expect(amis.getFriends).toHaveBeenCalled())
    expect(screen.queryByRole('heading', { name: 'Demandes d’amis' })).not.toBeInTheDocument()
  })

  it('are not even asked for by a visit account', () => {
    afficher(false)
    expect(amis.getFriends).not.toHaveBeenCalled()
  })
})
