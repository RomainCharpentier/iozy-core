/**
 * <b>The shelf page holds everything a room leaves out.</b>
 * A room stops at about ten works: if this page stopped too, the others could
 * no longer be reached at all.
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { CategoryPage } from './CategoryPage'
import { oeuvre, possession, typeDeCollection } from '@/test/fixtures'

vi.mock('@/common/api/tags', () => ({ listTags: vi.fn().mockResolvedValue([]) }))
const donnees = vi.hoisted(() => ({ useDonneesCollection: vi.fn() }))
vi.mock('@/pages/collection/useDonneesCollection', () => donnees)
vi.mock('@/common/api/works', () => ({ listWorks: vi.fn().mockResolvedValue([]) }))
vi.mock('@/common/api/experiences', () => ({ listAllExperiences: vi.fn().mockResolvedValue([]) }))

const JEU = typeDeCollection('VIDEO_GAME', 'Jeu vidéo')
const JEUX = Array.from({ length: 14 }, (_, i) => oeuvre({ titre: `Jeu ${String(i).padStart(2, '0')}`, typeId: JEU.id }))

function enrobage({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={[`/collection/${JEU.id}`]}>
        <Routes>
          <Route path="/collection/:entityTypeId" element={children} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  )
}

beforeEach(() => {
  localStorage.clear()
  donnees.useDonneesCollection.mockReturnValue({
    entities: JEUX,
    entityTypes: [JEU],
    ownerships: JEUX.map((jeu) => possession({ entityId: jeu.id })),
    progression: new Map(),
    owned: new Set<string>(),
    oeuvresVoulues: new Set<string>(),
    oeuvresSuivies: new Set<string>(),
    tomesVoulus: new Set<string>(),
    wishlist: { entries: [], variantsVoulus: new Set<string>(), isLoading: false },
    chargement: false,
    listeChargee: true,
    erreurs: [],
  })
})

describe('the shelf page of a category', () => {
  it('shows every work in covers, then in the arrangement of the room', async () => {
    render(<CategoryPage />, { wrapper: enrobage })

    expect(screen.getAllByRole('button', { name: /^Jeu \d+/ })).toHaveLength(14)
    await userEvent.click(screen.getByRole('radio', { name: 'Étagères' }))
    expect(screen.getByRole('heading', { name: 'Console à préciser' })).toBeInTheDocument()
  })

  it('offers the same view as the room', () => {
    render(<CategoryPage />, { wrapper: enrobage })

    expect(screen.getByRole('radio', { name: 'Compact' })).toBeInTheDocument()
  })

  it('shows everything when "À compléter" was remembered and nothing here has volumes', () => {
    localStorage.setItem('iozycore.preferencesCollection', JSON.stringify({ filtre: 'completer' }))
    render(<CategoryPage />, { wrapper: enrobage })

    expect(screen.getAllByRole('button', { name: /^Jeu \d+/ })).toHaveLength(14)
  })

  it('"Liste" draws the table, not the shelves again', async () => {
    render(<CategoryPage />, { wrapper: enrobage })
    await userEvent.click(screen.getByRole('radio', { name: 'Liste' }))

    expect(await screen.findByRole('table')).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Console à préciser' })).not.toBeInTheDocument()
  })
})
