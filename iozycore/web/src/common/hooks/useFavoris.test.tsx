/** The star of a work page: undoing a removal gives the favorite its place back in the row of the profile. */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { expect, it, vi } from 'vitest'
import { ToastContext, type ToastAction } from '@/common/lib/toast'
import { useFavoris } from './useFavoris'

const share = vi.hoisted(() => ({ listFavorites: vi.fn(), addFavorite: vi.fn(), removeFavorite: vi.fn() }))
vi.mock('@/common/api/share', () => share)

it('gives a favorite its place back when its removal is undone', async () => {
  share.listFavorites.mockResolvedValue(['naruto', 'monster', 'akira'])
  share.addFavorite.mockResolvedValue(undefined)
  share.removeFavorite.mockResolvedValue(undefined)
  const undo: ToastAction[] = []
  const client = new QueryClient()
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>
      <ToastContext.Provider value={(_message, action) => void undo.push(...(action ? [action].flat() : []))}>
        <MemoryRouter>{children}</MemoryRouter>
      </ToastContext.Provider>
    </QueryClientProvider>
  )
  const { result } = renderHook(() => useFavoris(), { wrapper })
  await waitFor(() => expect(result.current.estFavori('naruto')).toBe(true))

  await act(() => result.current.basculer('naruto'))
  await waitFor(() => expect(undo).toHaveLength(1))
  act(() => undo[0].onAction())

  await waitFor(() => expect(share.addFavorite).toHaveBeenCalledWith('naruto', 'monster'))
})
