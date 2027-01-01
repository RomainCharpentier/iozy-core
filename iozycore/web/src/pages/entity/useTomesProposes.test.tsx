import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { typeDeCollection } from '@/test/fixtures'
import { useTomesProposes } from './useTomesProposes'

const api = vi.hoisted(() => ({ searchVolumes: vi.fn(), listComicAlbums: vi.fn() }))
vi.mock('@/common/api/metadata', () => ({ searchVolumes: api.searchVolumes }))
vi.mock('@/common/api/comics', () => ({ listComicAlbums: api.listComicAlbums }))
const BD = typeDeCollection('COMIC', 'BD')
vi.mock('@/common/api/entityTypes', () => ({ listEntityTypes: () => Promise.resolve([BD]) }))

it('reads the albums of a comic by its record, never by its title', async () => {
  api.listComicAlbums.mockResolvedValue([{ number: 1, title: 'La magicienne trahie', imageUrl: 'https://x/1.jpg' }])
  const { result } = renderHook(() => useTomesProposes({ entityTypeId: BD.id, titre: 'Thorgal', attributs: { bnfId: 'cb34307115f' }, actif: true }), {
    wrapper: ({ children }) => <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>,
  })
  await waitFor(() => expect(result.current.candidats).toHaveLength(1))
  expect(result.current.candidats[0]).toMatchObject({ edition: '', volumeNumber: 1, title: 'La magicienne trahie' })
  expect(api.listComicAlbums).toHaveBeenCalledWith('cb34307115f')
  expect(api.searchVolumes).not.toHaveBeenCalled()
})
