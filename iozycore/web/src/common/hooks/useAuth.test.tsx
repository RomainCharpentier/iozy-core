/** A tab left open while someone else signs in from another one: nothing of the first account stays. */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { expect, it, vi } from 'vitest'
import { ApiError } from '@/common/api/client'
import { queryKeys } from '@/common/lib/queryKeys'
import { useAuth } from './useAuth'

const api = vi.hoisted(() => ({ lireCompte: vi.fn(), lireEtatAuth: vi.fn(), creerCompte: vi.fn() }))
vi.mock('@/common/api/auth', async (original) => ({ ...(await original<object>()), ...api }))

const account = (id: string) => ({ id, email: `${id}@example.com`, pseudo: id, admin: false, invite: false })

it('forgets what it kept when the account is no longer the same, and only then', async () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>
  api.lireCompte.mockResolvedValue(account('camille'))
  const { result } = renderHook(() => useAuth(), { wrapper })
  await waitFor(() => expect(result.current.compte?.id).toBe('camille'))
  client.setQueryData(queryKeys.wishlist.all, ['a wish of Camille'])

  await client.refetchQueries({ queryKey: queryKeys.auth.compte })
  expect(client.getQueryData(queryKeys.wishlist.all)).toEqual(['a wish of Camille'])

  api.lireCompte.mockResolvedValue(account('hugo'))
  await client.refetchQueries({ queryKey: queryKeys.auth.compte })
  expect(client.getQueryData(queryKeys.wishlist.all)).toBeUndefined()
  await waitFor(() => expect(result.current.compte?.id).toBe('hugo'))
})

it('knows at once that a new account chose nothing yet: the arrival starts with that question', async () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>
  api.lireCompte.mockRejectedValueOnce(new ApiError(401, 'Non connecté'))
  const { result } = renderHook(() => useAuth(), { wrapper })
  await waitFor(() => expect(result.current.enCoursDeVerification).toBe(false))

  // The answer to the sign-up says nothing of the preferences; `/me` does.
  api.creerCompte.mockResolvedValue({ ...account('ana'), preferences: null })
  api.lireCompte.mockResolvedValue({ ...account('ana'), preferences: { collections: null } })
  await result.current.creation.mutateAsync({ email: 'ana@example.com', motDePasse: 'un-mot-de-passe', pseudo: 'ana' })
  expect(client.getQueryData(queryKeys.auth.compte)).toMatchObject({ id: 'ana', preferences: { collections: null } })
})
