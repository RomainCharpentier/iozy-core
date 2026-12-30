import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { PremiereVisite, setMouvement } from '@/common/lib/motion'
import { NombreAnime } from './NombreAnime'

afterEach(() => {
  cleanup()
  setMouvement('system')
  vi.unstubAllGlobals()
})

it('counts up from zero when it appears, and ends on the exact value', async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
  // The frames of jsdom run on another clock than performance.now().
  vi.stubGlobal('requestAnimationFrame', (frame: FrameRequestCallback) => window.setTimeout(() => frame(performance.now()), 10))
  vi.stubGlobal('cancelAnimationFrame', (id: number) => window.clearTimeout(id))
  render(<NombreAnime valeur={28} arrivee dureeMs={60} />)
  expect(screen.getByText('0')).toBeInTheDocument()
  expect(await screen.findByText('28')).toBeInTheDocument()
})

it('shows the value at once when motion is reduced', () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
  setMouvement('reduced')
  render(<NombreAnime valeur={28} arrivee />)
  expect(screen.getByText('28')).toBeInTheDocument()
})

it('does not count up again on a page already seen', () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
  const page = (valeur: number) => <PremiereVisite.Provider value={false}><NombreAnime valeur={valeur} arrivee /></PremiereVisite.Provider>
  const { rerender } = render(page(0))
  rerender(page(28))
  expect(screen.getByText('28')).toBeInTheDocument()
})
