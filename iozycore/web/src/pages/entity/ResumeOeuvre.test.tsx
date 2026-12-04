/**
 * <b>A visitor never makes the server call the language model.</b>
 *
 * <p>The summary panel renders nothing for a visitor, but its query was declared
 * before that return: the request left, Gemini answered on the owner's quota,
 * and the text was thrown away. Nothing on the screen showed it.
 */
import { render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { ReactNode } from 'react'
import { ResumeOeuvre } from './ResumeOeuvre'

const auth = vi.hoisted(() => ({ useAuth: vi.fn() }))
vi.mock('@/common/hooks/useAuth', () => auth)

const api = vi.hoisted(() => ({ fetchWorkStory: vi.fn() }))
vi.mock('@/common/api/works', () => api)

function enrobage({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>
}

beforeEach(() => {
  vi.clearAllMocks()
  api.fetchWorkStory.mockResolvedValue({ summary: 'Un résumé.', soFar: null, upTo: null, ai: true, note: null, cachedAt: null })
})

describe('the summary of a work', () => {
  it('is not asked for a visitor', async () => {
    auth.useAuth.mockReturnValue({ estInvite: true, compte: null })

    render(<ResumeOeuvre entityId="e1" />, { wrapper: enrobage })
    // Let a pending query start, if one was going to.
    await new Promise((r) => setTimeout(r, 0))

    expect(api.fetchWorkStory).not.toHaveBeenCalled()
  })

  it('is asked for a signed-in account', async () => {
    auth.useAuth.mockReturnValue({ estInvite: false, compte: { id: 'u1', admin: false } })

    render(<ResumeOeuvre entityId="e1" />, { wrapper: enrobage })

    await screen.findByText(/Un résumé\./)
    expect(api.fetchWorkStory).toHaveBeenCalledWith('e1')
    expect(screen.getByText(/^Écrit par une IA :/)).toBeTruthy()
  })

  it('says when a kept text was written', async () => {
    auth.useAuth.mockReturnValue({ estInvite: false, compte: { id: 'u1', admin: false } })
    api.fetchWorkStory.mockResolvedValue({
      summary: 'Un résumé.', soFar: null, upTo: null, ai: true, note: null, cachedAt: '2026-11-03T10:00:00Z',
    })

    render(<ResumeOeuvre entityId="e1" />, { wrapper: enrobage })

    expect(await screen.findByText(/Écrit par une IA le 3 novembre 2026/)).toBeTruthy()
  })
})
