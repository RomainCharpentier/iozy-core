/**
 * The members in the search: the only way to reach another account's page
 * without knowing its address. Never oneself, never for a visit.
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { MembresTrouves } from './MembresTrouves'

const auth = vi.hoisted(() => ({ useAuth: vi.fn() }))
vi.mock('@/common/hooks/useAuth', () => auth)
const amis = vi.hoisted(() => ({ searchMembers: vi.fn() }))
vi.mock('@/common/api/friends', () => amis)

function afficher(texte: string) {
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter>
        <MembresTrouves texte={texte} />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  auth.useAuth.mockReturnValue({ compte: { pseudo: 'Romain', invite: false } })
  amis.searchMembers.mockResolvedValue([
    { pseudo: 'lea', avatarVersion: null },
    { pseudo: 'romain', avatarVersion: null },
  ])
})

describe('the members found', () => {
  it('lead to their page, oneself left out', async () => {
    afficher('a')
    expect(amis.searchMembers).not.toHaveBeenCalled()

    afficher('le')
    expect(await screen.findByRole('link', { name: /lea/ })).toHaveAttribute('href', '/u/lea')
    expect(screen.queryByRole('link', { name: /romain/ })).not.toBeInTheDocument()
  })

  it('are not searched for a visit', () => {
    auth.useAuth.mockReturnValue({ compte: { pseudo: 'visite', invite: true } })
    afficher('lea')
    expect(amis.searchMembers).not.toHaveBeenCalled()
  })
})
