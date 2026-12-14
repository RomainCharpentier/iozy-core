/**
 * <b>The palette finds what I have first, and opens it from the keyboard.</b>
 *
 * Typed, a title I own comes before the catalogue line; empty, the gestures
 * show. Arrows move the choice, Enter opens it: nothing to click.
 */
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Palette } from './Palette'

const works = vi.hoisted(() => ({ listWorks: vi.fn(), fetchWork: vi.fn() }))
vi.mock('@/common/api/works', () => works)
const types = vi.hoisted(() => ({ listEntityTypes: vi.fn() }))
vi.mock('@/common/api/entityTypes', () => types)
const entities = vi.hoisted(() => ({ searchEntities: vi.fn() }))
vi.mock('@/common/api/entities', () => entities)
const purchases = vi.hoisted(() => ({ acquireElement: vi.fn() }))
vi.mock('@/common/api/purchases', () => purchases)

function tomeDe(numero: number, state: string) {
  return { key: `volume-${numero}`, label: `Tome ${numero}`, number: numero, coverImageUrl: null, state, releaseDate: null, variantId: null, ownershipId: null, countedAsMissing: false, optional: false, linkedEntityId: null }
}

function fiche(id: string, title: string, tomes = 1) {
  return { id, entityTypeId: 't-jv', title, attributes: {}, tagIds: [], champsSaisis: [], variants: Array.from({ length: tomes }, (_, i) => ({ id: `${id}-v${i}` })) }
}

function oeuvre(entityId: string, title: string) {
  return {
    entityId,
    entityTypeId: 't-jv',
    title,
    coverImageUrl: null,
    collectorStatus: 'ONGOING',
    ownedCount: 1,
    totalCount: 1,
    missingCount: 0,
    wishedCount: 0,
    nextReleaseDate: null,
    lastMovedAt: null,
  }
}

function Adresse() {
  const { pathname, search } = useLocation()
  return <p data-adresse>{pathname + search}</p>
}

function afficher(onFermer = vi.fn()) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <Palette onFermer={onFermer} />
        <Routes>
          <Route path="*" element={<Adresse />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
  return onFermer
}

const adresse = () => document.querySelector('[data-adresse]')?.textContent

beforeEach(() => {
  vi.clearAllMocks()
  works.listWorks.mockResolvedValue([oeuvre('e1', 'Hades'), oeuvre('e2', 'Pokémon Écarlate'), oeuvre('e3', 'Frieren')])
  types.listEntityTypes.mockResolvedValue([{ id: 't-jv', label: 'Jeu vidéo' }])
  entities.searchEntities.mockResolvedValue([])
})

describe('the palette', () => {
  it('offers the gestures and the works moved last when nothing is typed', async () => {
    afficher()
    expect(screen.getByRole('option', { name: /Scanner un code-barres/ })).toBeInTheDocument()
    expect(await screen.findByRole('group', { name: 'Repris récemment' })).toBeInTheDocument()
    expect(screen.getByText('3 œuvres chez toi')).toBeInTheDocument()
  })

  it('finds a title I have before the catalogue, accents aside', async () => {
    afficher()
    await screen.findByText('3 œuvres chez toi')
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'pokemon' } })
    const options = screen.getAllByRole('option').map((o) => o.textContent)
    expect(options).toEqual(['Pokémon ÉcarlateJeu vidéo', 'Chercher « pokemon » hors du catalogue'])
  })

  it('shows what the installation knows and I do not have, between mine and the providers', async () => {
    entities.searchEntities.mockResolvedValue([fiche('e1', 'Hades'), fiche('h2', 'Hades II'), fiche('h3', 'Hades vide', 0)])
    afficher()
    await screen.findByText('3 œuvres chez toi')
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'hades' } })
    expect(await screen.findByRole('group', { name: 'Dans le catalogue de l’installation' })).toBeInTheDocument()
    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual([
      'HadesJeu vidéo',
      'Hades IIPas chez toi · Jeu vidéo',
      'Chercher « hades » hors du catalogue',
    ])
  })

  it('keeps the line I chose when the catalogue answers late', async () => {
    let repondre: (valeur: unknown) => void = () => undefined
    entities.searchEntities.mockReturnValue(new Promise((r) => (repondre = r)))
    afficher()
    await screen.findByText('3 œuvres chez toi')
    const champ = screen.getByRole('combobox')
    fireEvent.change(champ, { target: { value: 'hades' } })
    fireEvent.keyDown(champ, { key: 'ArrowDown' })
    await waitFor(() => expect(entities.searchEntities).toHaveBeenCalled())
    repondre([fiche('h2', 'Hades II')])
    await screen.findByRole('option', { name: /Hades II/ })
    expect(screen.getByRole('option', { name: /Chercher « hades »/ })).toHaveAttribute('aria-selected', 'true')
  })

  it('turns "frieren 14" into adding the volume 14, run by Ctrl + Enter from any line', async () => {
    works.fetchWork.mockResolvedValue({ entityId: 'e3', elements: [tomeDe(13, 'OWNED'), tomeDe(14, 'MISSING')] })
    purchases.acquireElement.mockResolvedValue({ ownershipId: 'o', entityId: 'e3', variantId: null, wishRemoved: false })
    const onFermer = afficher()
    await screen.findByText('3 œuvres chez toi')
    const champ = screen.getByRole('combobox')
    fireEvent.change(champ, { target: { value: 'frieren 14' } })
    const geste = await screen.findByRole('option', { name: 'Ajouter le tome 14 de Frieren à ta collection' })
    expect(screen.getAllByRole('option')[0]).toBe(geste)
    expect(screen.getByRole('option', { name: /^Frieren/ })).toBeInTheDocument()
    fireEvent.keyDown(champ, { key: 'ArrowDown' })
    fireEvent.keyDown(champ, { key: 'Enter', ctrlKey: true })
    await waitFor(() => expect(purchases.acquireElement).toHaveBeenCalledWith('e3', 'volume-14'))
    expect(onFermer).toHaveBeenCalled()
  })

  it('says I have the volume instead of offering to add it', async () => {
    works.fetchWork.mockResolvedValue({ entityId: 'e3', elements: [tomeDe(13, 'OWNED')] })
    afficher()
    await screen.findByText('3 œuvres chez toi')
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'frieren 13' } })
    expect(await screen.findByRole('option', { name: 'Tu as le tome 13 de Frieren' })).toBeInTheDocument()
    expect(screen.queryByRole('option', { name: /Ajouter/ })).not.toBeInTheDocument()
  })

  it('opens the chosen line with the arrows and Enter', async () => {
    const onFermer = afficher()
    await screen.findByText('3 œuvres chez toi')
    const champ = screen.getByRole('combobox')
    fireEvent.change(champ, { target: { value: 'hades' } })
    fireEvent.keyDown(champ, { key: 'ArrowDown' })
    expect(screen.getByRole('option', { name: /Chercher « hades »/ })).toHaveAttribute('aria-selected', 'true')
    fireEvent.keyDown(champ, { key: 'ArrowUp' })
    fireEvent.keyDown(champ, { key: 'Enter' })
    expect(adresse()).toBe('/entity/e1')
    expect(onFermer).toHaveBeenCalled()
  })

  it('hands what nothing here knows to the catalogue search', async () => {
    afficher()
    await screen.findByText('3 œuvres chez toi')
    const champ = screen.getByRole('combobox')
    fireEvent.change(champ, { target: { value: 'zelda wind' } })
    fireEvent.keyDown(champ, { key: 'Enter' })
    expect(adresse()).toBe('/add?q=zelda%20wind')
  })
})
