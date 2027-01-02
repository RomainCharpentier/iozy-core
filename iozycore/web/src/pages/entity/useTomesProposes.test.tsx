import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { typeDeCollection } from '@/test/fixtures'
import { useTomesProposes } from './useTomesProposes'

const api = vi.hoisted(() => ({ searchVolumes: vi.fn(), shippedVolumes: vi.fn(), listComicAlbums: vi.fn() }))
vi.mock('@/common/api/metadata', () => ({ searchVolumes: api.searchVolumes, shippedVolumes: api.shippedVolumes }))
vi.mock('@/common/api/comics', () => ({ listComicAlbums: api.listComicAlbums }))
const BD = typeDeCollection('COMIC', 'BD')
const MANGA = typeDeCollection('MANGA', 'Manga')
vi.mock('@/common/api/entityTypes', () => ({ listEntityTypes: () => Promise.resolve([BD, MANGA]) }))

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

it('shows the shipped volumes of a manga until the sources answer, then theirs', async () => {
  const volume = (imageUrl: string | null) => ({ volumes: [{ edition: 'Kana', volumeNumber: 1, title: 'Bloom', imageUrl, alreadyOwned: false }], quotaExceeded: false })
  let answer: (value: unknown) => void = () => {}
  api.searchVolumes.mockReturnValue(new Promise((resolve) => { answer = resolve }))
  api.shippedVolumes.mockResolvedValue(volume(null))
  const { result } = renderHook(() => useTomesProposes({ entityTypeId: MANGA.id, titre: 'Bloom', attributs: { malId: '144267' }, actif: true }), {
    wrapper: ({ children }) => <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>,
  })
  await waitFor(() => expect(result.current.candidats).toHaveLength(1))
  expect(result.current.candidats[0].imageUrl).toBeNull()
  expect(api.shippedVolumes).toHaveBeenCalledWith(MANGA.id, 'Bloom', '144267')
  answer(volume('https://x/1.jpg'))
  await waitFor(() => expect(result.current.candidats[0].imageUrl).toBe('https://x/1.jpg'))
})
