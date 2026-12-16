import { QueryClient, QueryClientProvider, useMutation } from '@tanstack/react-query'
import { act, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { expect, it } from 'vitest'
import { useErreurDuGeste } from './useErreurDuGeste'

function Enveloppe({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>
}

function monter() {
  return renderHook(
    () => {
      const { erreur, suivi } = useErreurDuGeste()
      const ajouter = useMutation({ mutationFn: (fin: Promise<void>) => fin, ...suivi })
      const retirer = useMutation({ mutationFn: (fin: Promise<void>) => fin, ...suivi })
      return { erreur, ajouter, retirer }
    },
    { wrapper: Enveloppe },
  ).result
}

const echec = (message: string) => Promise.reject(new Error(message))

it('shows the last failure, not an older one of another gesture', async () => {
  const ecran = monter()
  await act(() => ecran.current.ajouter.mutateAsync(echec('ajout')).catch(() => {}))
  expect(ecran.current.erreur?.message).toBe('ajout')
  await act(() => ecran.current.retirer.mutateAsync(echec('retrait')).catch(() => {}))
  expect(ecran.current.erreur?.message).toBe('retrait')
  await act(() => ecran.current.ajouter.mutateAsync(Promise.resolve()))
  expect(ecran.current.erreur).toBeNull()
})

it('keeps the failure of a slow gesture when a later one has succeeded', async () => {
  const ecran = monter()
  let echouer: (echec: Error) => void = () => {}
  const lent = new Promise<void>((_ok, rejeter) => (echouer = rejeter))
  act(() => ecran.current.ajouter.mutate(lent))
  await act(() => ecran.current.retirer.mutateAsync(Promise.resolve()))
  await act(async () => echouer(new Error('ajout')))
  expect(ecran.current.erreur?.message).toBe('ajout')
})
