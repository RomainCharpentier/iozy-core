/** The filters live in the address: opening a work and coming back finds them again. */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { expect, it, vi } from 'vitest'
import { oeuvre } from '@/test/fixtures'
import { useFiltresCollection } from './useFiltresCollection'

vi.mock('@/common/api/tags', () => ({ listTags: vi.fn().mockResolvedValue([]) }))

function open(address: string) {
  const client = new QueryClient()
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[address]}>{children}</MemoryRouter>
    </QueryClientProvider>
  )
  return renderHook(() => ({ filtres: useFiltresCollection(), address: useLocation().search }), { wrapper }).result
}

it('writes the state and the tag in the address, next to what is typed', () => {
  const page = open('/collection/manga?q=ber')
  act(() => page.current.filtres.definirStatus('INCOMPLETE'))
  act(() => page.current.filtres.definirTag('lu'))
  expect(page.current.address).toBe('?q=ber&etat=incomplete&tag=lu')

  act(() => page.current.filtres.reinitialiser())
  expect(page.current.address).toBe('?q=ber')
})

it('reads them back from the address', () => {
  const { filtres } = open('/collection/manga?etat=complete&tag=lu').current
  expect([filtres.status, filtres.tagId, filtres.nombreActifs]).toEqual(['COMPLETE', 'lu', 2])
  expect(filtres.porteLeTag(oeuvre({ titre: 'Berserk', tags: ['lu'] }))).toBe(true)
  expect(filtres.porteLeTag(oeuvre({ titre: 'Vagabond' }))).toBe(false)
})

it('ignores a state it does not know', () => {
  expect(open('/collection/manga?etat=nimporte').current.filtres.status).toBe('ALL')
})
