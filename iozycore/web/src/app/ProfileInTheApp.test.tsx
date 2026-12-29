/**
 * <b>The profile of a friend is a page of the app.</b> Signed in, the bars stay
 * around it; without an account, there is nothing private to navigate to.
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, expect, it, vi } from 'vitest'
import { ApiError } from '@/common/api/client'
import App from './App'

const api = vi.hoisted(() => ({ lireCompte: vi.fn(), getPublicProfile: vi.fn() }))
vi.mock('@/common/api/auth', async (actual) => ({ ...(await actual<object>()), lireCompte: api.lireCompte }))
vi.mock('@/common/api/share', async (actual) => ({ ...(await actual<object>()), getPublicProfile: api.getPublicProfile }))

function open() {
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter initialEntries={['/u/lea']}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  // Every other call of the shell: no answer needed here.
  vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})))
  api.getPublicProfile.mockResolvedValue({
    favorites: [], collection: [], wishlist: [], avatarVersion: null, memberSince: '2026-08', copies: 3,
    activity: [], newestFirst: [], ratings: {}, tierLists: [], friends: [],
  })
})

it('keeps the navigation around the profile of a friend', async () => {
  api.lireCompte.mockResolvedValue({ id: '1', email: 'a@exemple.test', pseudo: 'A', admin: false, invite: false })
  open()

  expect(await screen.findByRole('heading', { level: 1, name: 'lea' })).toBeInTheDocument()
  expect(await screen.findAllByRole('navigation', { name: 'Navigation principale' })).not.toHaveLength(0)
})

it('shows the page alone without an account, not the sign-in form', async () => {
  api.lireCompte.mockRejectedValue(new ApiError(401, 'Non connecté'))
  open()

  expect(await screen.findByRole('heading', { level: 1, name: 'lea' })).toBeInTheDocument()
  expect(screen.queryByRole('navigation', { name: 'Navigation principale' })).not.toBeInTheDocument()
})
