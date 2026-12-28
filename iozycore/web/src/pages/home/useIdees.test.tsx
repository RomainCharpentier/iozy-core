/**
 * <b>When the ideas do not come, the wall says why.</b>
 *
 * <p>The waiting tiles vanished and nothing replaced them: a failed request, a
 * missing Gemini key and a busy model all looked like "no ideas today".
 */
import { renderHook, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { ReactNode } from 'react'
import { useIdees } from './useIdees'

const auth = vi.hoisted(() => ({ useAuth: vi.fn() }))
vi.mock('@/common/hooks/useAuth', () => auth)

const api = vi.hoisted(() => ({ fetchRecommendations: vi.fn() }))
vi.mock('@/common/api/home', () => api)

function enrobage({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>
}

function enrobageStable() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>
}

beforeEach(() => {
  vi.clearAllMocks()
  window.localStorage.clear()
  auth.useAuth.mockReturnValue({ estInvite: false })
})

describe('the ideas of the wall', () => {
  it('say the server note when there are none', async () => {
    api.fetchRecommendations.mockResolvedValue({
      items: [],
      ai: false,
      note: 'Les recommandations demandent une clé Gemini, absente ici.',
    })

    const { result } = renderHook(() => useIdees(), { wrapper: enrobage })

    await waitFor(() => expect(result.current.absence).toBe('Les recommandations demandent une clé Gemini, absente ici.'))
    expect(result.current.enEchec).toBe(false)
  })

  it('say that the request failed, and can be asked again', async () => {
    api.fetchRecommendations.mockRejectedValue(new Error('réseau'))

    const { result } = renderHook(() => useIdees(), { wrapper: enrobage })

    await waitFor(() => expect(result.current.absence).toBe('Les idées du jour n’ont pas pu être chargées.'))
    expect(result.current.enEchec).toBe(true)
  })

  it('say nothing when ideas came', async () => {
    api.fetchRecommendations.mockResolvedValue({
      items: [{ title: 'Frieren', imageUrl: null, entityTypeId: 't1', why: 'parce que' }],
      ai: true,
      note: null,
    })

    const { result } = renderHook(() => useIdees(), { wrapper: enrobage })

    await waitFor(() => expect(result.current.idees).toHaveLength(1))
    expect(result.current.absence).toBeNull()
  })
})

/**
 * <b>The ideas kept in the browser belong to one account.</b>
 *
 * <p>They name the works they come from ("Du même auteur que Vagabond"): shown
 * to the next account signed in on the same device, they told it what the first
 * one owns.
 */
describe('the ideas kept for the day', () => {
  const ideesDeCamille = {
    items: [{ title: 'Real', imageUrl: null, entityTypeId: 't1', why: 'Du même auteur que Vagabond' }],
    ai: false,
    note: null,
  }

  async function garderPour(compteId: string) {
    auth.useAuth.mockReturnValue({ estInvite: false, compte: { id: compteId } })
    api.fetchRecommendations.mockResolvedValue(ideesDeCamille)
    const { result } = renderHook(() => useIdees(), { wrapper: enrobage })
    await waitFor(() => expect(result.current.idees).toHaveLength(1))
  }

  it('come back at once for the same account', async () => {
    await garderPour('camille')
    api.fetchRecommendations.mockReturnValue(new Promise(() => {}))

    const { result } = renderHook(() => useIdees(), { wrapper: enrobage })

    expect(result.current.idees.map((i) => i.why)).toEqual(['Du même auteur que Vagabond'])
  })

  it('leave with the account, in a page that stays open', async () => {
    auth.useAuth.mockReturnValue({ estInvite: false, compte: { id: 'camille' } })
    api.fetchRecommendations.mockResolvedValue(ideesDeCamille)
    const { result, rerender } = renderHook(() => useIdees(), { wrapper: enrobageStable() })
    await waitFor(() => expect(result.current.idees).toHaveLength(1))

    auth.useAuth.mockReturnValue({ estInvite: false, compte: { id: 'hugo' } })
    api.fetchRecommendations.mockReturnValue(new Promise(() => {}))
    rerender()

    expect(result.current.idees).toEqual([])
  })

  it('are never shown to another account', async () => {
    await garderPour('camille')
    auth.useAuth.mockReturnValue({ estInvite: false, compte: { id: 'hugo' } })
    api.fetchRecommendations.mockReturnValue(new Promise(() => {}))

    const { result } = renderHook(() => useIdees(), { wrapper: enrobage })

    expect(result.current.idees).toEqual([])
  })
})
