/**
 * <b>The palette finds what I have first, and opens it from the keyboard.</b>
 *
 * Typed, a title I own comes before the catalogue line; empty, the gestures
 * show. Arrows move the choice, Enter opens it: nothing to click.
 */
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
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
const purchases = vi.hoisted(() => ({ acquireElement: vi.fn(), listToBuy: vi.fn() }))
vi.mock('@/common/api/purchases', () => purchases)
const insights = vi.hoisted(() => ({ getCollectionValue: vi.fn() }))
vi.mock('@/common/api/insights', () => insights)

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

function manque(entityId: string, kind: string, numeros: (number | null)[], releaseDate: string | null = null) {
  return { entityId, entityTypeId: 't-jv', title: entityId, coverImageUrl: null, kind, collectorStatus: 'ONGOING', releaseDate, releasePrecision: null, elements: numeros.map((number) => ({ key: `volume-${number}`, label: `Tome ${number}`, number, coverImageUrl: null, state: 'MISSING', releaseDate })) }
}

function valeur(totalKnownValue: number, pricedOwnershipCount: number, totalActiveOwnershipCount: number) {
  return { totalKnownValue, pricedOwnershipCount, totalActiveOwnershipCount, byType: [], usedKnownValue: 0, usedPricedCount: 0 }
}

/** Opens the palette and types, once my works are read. */
async function taper(value: string) {
  afficher()
  await screen.findByText(/œuvres? chez toi/)
  fireEvent.change(screen.getByRole('combobox'), { target: { value } })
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

  it('sends a typed barcode to the scan, and never offers it as a title', async () => {
    await taper('978-2-7234-8852-5')
    expect(screen.queryByRole('option', { name: /hors du catalogue/ })).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('option', { name: 'Chercher le code-barres 9782723488525' }))
    expect(adresse()).toBe('/scan?code=9782723488525')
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

  it('runs what is typed now, not the volume of the text before', async () => {
    works.fetchWork.mockResolvedValue({ entityId: 'e3', elements: [tomeDe(1, 'MISSING'), tomeDe(14, 'MISSING')] })
    purchases.acquireElement.mockResolvedValue({ ownershipId: 'o', entityId: 'e3', variantId: null, wishRemoved: false })
    afficher()
    await screen.findByText('3 œuvres chez toi')
    const champ = screen.getByRole('combobox')
    fireEvent.change(champ, { target: { value: 'frieren 1' } })
    await screen.findByRole('option', { name: 'Ajouter le tome 1 de Frieren à ta collection' })

    fireEvent.change(champ, { target: { value: 'frieren 14' } })
    fireEvent.keyDown(champ, { key: 'Enter' })

    await waitFor(() => expect(purchases.acquireElement).toHaveBeenCalledExactlyOnceWith('e3', 'volume-14'))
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

  it('says the catalogue is down while my works still answer', async () => {
    entities.searchEntities.mockRejectedValue(new Error('503'))
    await taper('hades')
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Indisponible pour le moment : le catalogue de l’installation'))
    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual(['HadesJeu vidéo', 'Chercher « hades » hors du catalogue'])
  })

  it('says my works are down, and does not claim that a catalogue title is not mine', async () => {
    works.listWorks.mockRejectedValue(new Error('503'))
    entities.searchEntities.mockResolvedValue([fiche('e1', 'Hades')])
    afficher()
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Indisponible pour le moment : ta collection'))
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'hades' } })
    expect((await screen.findByRole('option', { name: /^Hades/ })).textContent).toBe('HadesJeu vidéo')
  })

  it('answers "valeur" with the total and what it covers', async () => {
    insights.getCollectionValue.mockResolvedValue(valeur(1074, 132, 145))
    await taper('Valeur')
    const reponse = await screen.findByRole('option', { name: /1\s074,00\s€ en neuf/ })
    expect(reponse).toHaveTextContent('Prix connu pour 132 objets sur 145')
    expect(screen.getAllByRole('option')[0]).toBe(reponse)
    fireEvent.keyDown(screen.getByRole('combobox'), { key: 'Enter' })
    expect(adresse()).toBe('/collection?chiffres=1')
  })

  it('gives a value that covers too little as a sentence, not as the title', async () => {
    insights.getCollectionValue.mockResolvedValue(valeur(29.8, 2, 96))
    await taper('valeur')
    const reponse = await screen.findByRole('option', { name: /^Valeur de ta collection/ })
    expect(reponse).toHaveTextContent(/n’est connu que pour 2 de tes 96 objets/)
  })

  it('gives no value for an empty collection, and says when it cannot be read', async () => {
    insights.getCollectionValue.mockResolvedValueOnce(valeur(0, 0, 0))
    await taper('valeur')
    await waitFor(() => expect(insights.getCollectionValue).toHaveBeenCalled())
    expect(screen.queryByRole('group', { name: 'Réponse' })).not.toBeInTheDocument()
    cleanup()
    insights.getCollectionValue.mockRejectedValueOnce(new Error('503'))
    await taper('valeur')
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('la valeur de ta collection'))
  })

  it.each(['manque', 'manques'])('answers "%s" with one next volume per series, out already, wishes and boxes aside', async (mot) => {
    purchases.listToBuy.mockResolvedValue([
      manque('kingdom', 'COMPLETE', [3, 4, 5]),
      manque('frieren', 'UPCOMING', [14], '2020-01-10'),
      manque('frieren', 'COMPLETE', [13]),
      manque('one-piece', 'UPCOMING', [120], '2999-01-10'),
      manque('naruto', 'WISH', [1]),
      manque('catan', 'COMPLETE', [null]),
    ])
    await taper(mot)
    expect(await screen.findByRole('option', { name: '2 prochains tomes te manquent' })).toBeInTheDocument()
    fireEvent.keyDown(screen.getByRole('combobox'), { key: 'Enter' })
    expect(adresse()).toBe('/to-buy')
  })

  it('keeps a title that matches before the answer', async () => {
    works.listWorks.mockResolvedValue([oeuvre('e9', 'Le Manque')])
    entities.searchEntities.mockResolvedValue([fiche('h9', 'Manque de chance')])
    purchases.listToBuy.mockResolvedValue([])
    await taper('manque')
    await screen.findByRole('option', { name: /Manque de chance/ })
    await screen.findByRole('option', { name: 'Aucun tome ne te manque' })
    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual([
      'Le ManqueJeu vidéo',
      'Manque de chancePas chez toi · Jeu vidéo',
      'Aucun tome ne te manque',
      'Chercher « manque » hors du catalogue',
    ])
    fireEvent.keyDown(screen.getByRole('combobox'), { key: 'Enter' })
    expect(adresse()).toBe('/entity/e9')
  })

  it('reads neither the value nor the missing volumes for another text', async () => {
    await taper('valeureux')
    await waitFor(() => expect(entities.searchEntities).toHaveBeenCalled())
    expect(insights.getCollectionValue).not.toHaveBeenCalled()
    expect(purchases.listToBuy).not.toHaveBeenCalled()
  })
})
