/**
 * <b>"Mes manques", as it reads (owner's mockup, 2026-12-29).</b>
 *
 * The network is simulated, the rest is real (QueryClient, router, toast
 * context). What is checked is the text on screen: one card per series with the
 * next volume to buy, the button that registers it and can be undone, the
 * panel of everything a series lacks, the sums, and the empty states.
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { ReactNode } from 'react'
import { ToBuyPage } from './ToBuyPage'
import { ToastContext, type ToastAction } from '@/common/lib/toast'
import type { ToBuyLineDto } from '@/common/types/api'

const api = vi.hoisted(() => ({
  listToBuy: vi.fn(),
  fetchCollectionSpending: vi.fn(),
  acquireElement: vi.fn(),
}))
const possessions = vi.hoisted(() => ({ deleteOwnership: vi.fn() }))
const envies = vi.hoisted(() => ({ addToWishlist: vi.fn(), listWishlist: vi.fn(), removeFromWishlist: vi.fn() }))

vi.mock('@/common/api/purchases', () => api)
const analyse = vi.hoisted(() => ({ getNearCompleteSuggestions: vi.fn() }))
vi.mock('@/common/api/purchaseAnalysis', () => analyse)
vi.mock('@/common/api/ownerships', () => possessions)
vi.mock('@/common/api/wishlist', () => envies)
vi.mock('@/common/api/entityTypes', () => ({
  listEntityTypes: vi.fn().mockResolvedValue([
    { id: 'manga', label: 'Mangas' },
    { id: 'jeux', label: 'Jeux de société' },
  ]),
}))
const oeuvres = vi.hoisted(() => ({
  listWorks: vi.fn(),
  fetchPocket: vi.fn(),
  setCollectorStatus: vi.fn(),
  listExclusions: vi.fn(),
  excludeElement: vi.fn(),
  includeElement: vi.fn(),
}))
vi.mock('@/common/api/works', () => oeuvres)
const valeurs = vi.hoisted(() => ({ getCollectionValue: vi.fn() }))
vi.mock('@/common/api/insights', () => valeurs)
const auth = vi.hoisted(() => ({ estInvite: false }))
vi.mock('@/common/hooks/useAuth', () => ({ useAuth: () => ({ estInvite: auth.estInvite }) }))

const messages: { texte: string; actions: ToastAction[] }[] = []


const FRIEREN: ToBuyLineDto = {
  entityId: 'frieren',
  entityTypeId: 'manga',
  title: 'Frieren',
  coverImageUrl: null,
  kind: 'COMPLETE',
  collectorStatus: 'ONGOING',
  releaseDate: null,
  releasePrecision: null,
  elements: [
    { key: 'volume-11', label: 'Tome 11', number: 11, coverImageUrl: null, state: 'MISSING', releaseDate: null },
    { key: 'volume-12', label: 'Tome 12', number: 12, coverImageUrl: null, state: 'MISSING', releaseDate: null },
  ],
}

const CATAN: ToBuyLineDto = {
  ...FRIEREN,
  entityId: 'catan',
  entityTypeId: 'jeux',
  title: 'Catan : Marins',
  kind: 'WISH',
  elements: [{ key: 'work', label: 'Catan : Marins', number: null, coverImageUrl: null, state: 'WANTED', releaseDate: null }],
}

function afficher(): void {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  function Enrobage({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>
        <ToastContext.Provider value={(texte, action) => void messages.push({ texte, actions: action ? [action].flat() : [] })}>
          <MemoryRouter initialEntries={['/to-buy']}>{children}</MemoryRouter>
        </ToastContext.Provider>
      </QueryClientProvider>
    )
  }
  render(
    <Routes>
      <Route path="/to-buy" element={<ToBuyPage />}>
        <Route path="analyse" element={<h2>Analyser une annonce</h2>} />
      </Route>
    </Routes>,
    { wrapper: Enrobage },
  )
}

beforeEach(() => {
  messages.length = 0
  vi.clearAllMocks()
  api.listToBuy.mockResolvedValue([FRIEREN, CATAN])
  api.fetchCollectionSpending.mockResolvedValue({ spent: 2340, pricedCount: 180, unpricedCount: 12 })
  valeurs.getCollectionValue.mockResolvedValue({
    totalKnownValue: 2900, pricedOwnershipCount: 190, totalActiveOwnershipCount: 192, usedKnownValue: 1100, usedPricedCount: 150, byType: [],
  })
  analyse.getNearCompleteSuggestions.mockResolvedValue([])
  oeuvres.listWorks.mockResolvedValue([])
  oeuvres.fetchPocket.mockResolvedValue([])
  oeuvres.listExclusions.mockResolvedValue([])
  auth.estInvite = false
})

describe('the to-buy page', () => {
  it('adds the known prices only, and says what the collection already cost', async () => {
    analyse.getNearCompleteSuggestions.mockResolvedValue([
      {
        entityId: 'frieren', seriesTitle: 'Frieren', editionName: 'Ki-oon', ownedCount: 10, totalVolumes: 12, missingCount: 2,
        missingVolumeNumbers: [11, 12], cataloguedMissingVolumeNumbers: [], estimatedCostToComplete: 15.9, costToCompleteBasis: 'OBSERVED_MARKET',
      },
    ])
    afficher()

    const bilan = await screen.findByRole('region', { name: 'Pour tout avoir' })
    // Catan has no price: it is counted, never guessed.
    await waitFor(() => expect(bilan).toHaveTextContent(/3 en vente, pas encore chez toi ≈ 15,90\s€ pour les 2 au prix connu/))
    const valeurs = screen.getByRole('region', { name: 'Ta collection' })
    expect(valeurs).toHaveTextContent(/2\s340,00\s€ déjà payés, 12 sans prix/)
    // What it is worth, new and second-hand, each from known prices only.
    await waitFor(() => expect(valeurs).toHaveTextContent(/≈ 2\s900,00\s€ en neuf, prix connu pour 190 sur 192/))
    expect(valeurs).toHaveTextContent(/≈ 1\s100,00\s€ en occasion, prix connu pour 150 sur 192/)
    expect(screen.queryByText(/budget/i)).not.toBeInTheDocument()
  })

  it('names the page "Mes manques" as its main heading', async () => {
    afficher()

    expect(await screen.findByRole('heading', { level: 1, name: 'Mes manques' })).toBeInTheDocument()
  })

  it('shows one card per series with its next volume, and the wishes apart', async () => {
    afficher()

    const envies = await screen.findByRole('region', { name: /^Tes envies/ })
    expect(envies).toHaveTextContent('Catan : MarinsJeux de société')
    const suite = screen.getByRole('region', { name: /^À continuer/ })
    expect(suite).toHaveTextContent('FrierenTome 11puis 1 autre')
    expect(within(suite).getByRole('button', { name: 'J’ai le 11 de Frieren' })).toBeInTheDocument()
    // A single object opens its page; there is nothing more to choose in it.
    expect(within(envies).getByRole('link', { name: /Catan : Marins/ })).toHaveAttribute('href', '/entity/catan')
  })

  it('keeps one category at a time, in the cards and in the count', async () => {
    afficher()

    await userEvent.click(await screen.findByRole('button', { name: 'Jeux de société' }))
    expect(screen.queryByText('Frieren')).not.toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Pour tout avoir' })).toHaveTextContent('1 en vente')
    // The sums of the collection are of all of it: they do not stand beside one category.
    expect(screen.queryByRole('region', { name: 'Ta collection' })).not.toBeInTheDocument()
  })

  it('sets apart what comes later, with its date and no button', async () => {
    api.listToBuy.mockResolvedValue([
      { ...FRIEREN, kind: 'UPCOMING', elements: [{ ...FRIEREN.elements[0], state: 'UPCOMING', releaseDate: '2099-01-21' }] },
    ])
    afficher()

    const futur = await screen.findByRole('region', { name: /^À paraître/ })
    expect(futur).toHaveTextContent(/Tome 11sort le 21 janvier/)
    expect(within(futur).queryByRole('button', { name: /^J’ai/ })).not.toBeInTheDocument()
    // It is not on sale: not counted.
    expect(screen.getByText('Rien')).toBeInTheDocument()
  })

  it('calls a series almost complete from half of its volumes, never a game by its expansions', async () => {
    const wonders: ToBuyLineDto = {
      ...FRIEREN,
      entityId: 'wonders',
      entityTypeId: 'jeux',
      title: '7 Wonders',
      coverImageUrl: 'https://example.com/boite.jpg',
      elements: [
        { key: 'exp-armada', label: 'Armada', number: null, coverImageUrl: 'https://example.com/armada.jpg', state: 'MISSING', releaseDate: null },
        { key: 'exp-babel', label: 'Babel', number: null, coverImageUrl: null, state: 'MISSING', releaseDate: null },
      ],
    }
    api.listToBuy.mockResolvedValue([FRIEREN, wonders])
    const oeuvre = (entityId: string, ownedCount: number, totalCount: number, ownedNumbers: number[]) => ({
      entityId, entityTypeId: 'x', title: entityId, ownedCount, totalCount, wishedCount: 0, ownedNumbers, missingNumbers: [], ownedLabels: [],
    })
    oeuvres.listWorks.mockResolvedValue([
      { ...oeuvre('frieren', 10, 13, []), coverImageUrl: null, collectorStatus: 'ONGOING', missingCount: 3, nextReleaseDate: null, lastMovedAt: null },
      { ...oeuvre('wonders', 28, 29, []), coverImageUrl: null, collectorStatus: 'ONGOING', missingCount: 1, nextReleaseDate: null, lastMovedAt: null },
    ])
    oeuvres.fetchPocket.mockResolvedValue([oeuvre('frieren', 10, 13, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]), oeuvre('wonders', 28, 29, [])])
    afficher()

    expect(await screen.findByRole('region', { name: /^Bientôt complètes/ })).toHaveTextContent('Frieren')
    const suite = screen.getByRole('region', { name: /^À continuer/ })
    expect(suite).toHaveTextContent('7 WondersArmada')
    expect(within(suite).getByRole('button', { name: 'J’ai Armada de 7 Wonders' })).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: /^Frieren/ }))
    expect(screen.getByRole('dialog', { name: 'Ce qui manque de Frieren' })).toHaveTextContent('10 sur 13, il en manque 2')
  })

  it('registers the next volume in one click, and shows the one after', async () => {
    api.acquireElement.mockImplementation(async () => {
      api.listToBuy.mockResolvedValue([{ ...FRIEREN, elements: [FRIEREN.elements[1]] }, CATAN])
      return { ownershipId: 'o1', entityId: 'frieren', variantId: null, wishRemoved: false }
    })
    afficher()

    await userEvent.click(await screen.findByRole('button', { name: 'J’ai le 11 de Frieren' }))
    expect(await screen.findByRole('button', { name: 'J’ai le 12 de Frieren' })).toBeInTheDocument()
    await waitFor(() => expect(messages.at(-1)?.texte).toBe('Frieren, tome\u00a011 : dans ta collection'))
    expect(api.acquireElement).toHaveBeenCalledTimes(1)
    expect(api.acquireElement).toHaveBeenCalledWith('frieren', 'volume-11')
  })

  it('does not register the volume after on a double click', async () => {
    api.acquireElement.mockResolvedValue({ ownershipId: 'o1', entityId: 'frieren', variantId: null, wishRemoved: false })
    afficher()

    await userEvent.dblClick(await screen.findByRole('button', { name: 'J’ai le 11 de Frieren' }))
    await waitFor(() => expect(messages).toHaveLength(1))
    expect(api.acquireElement).toHaveBeenCalledTimes(1)
  })

  it('chooses one volume alone in the panel of its series', async () => {
    api.acquireElement.mockResolvedValue({ ownershipId: 'o1', entityId: 'frieren', variantId: null, wishRemoved: false })
    afficher()

    await userEvent.click(await screen.findByRole('button', { name: /^Frieren/ }))
    const volet = screen.getByRole('dialog', { name: 'Ce qui manque de Frieren' })
    expect(within(volet).getByRole('link', { name: 'Frieren' })).toHaveAttribute('href', '/entity/frieren')
    expect(within(volet).getByRole('button', { name: 'Je l’ai' })).toBeDisabled()
    await userEvent.click(within(volet).getByRole('button', { name: 'Tome 12, Frieren' }))
    expect(within(volet).getByRole('button', { name: 'Tome 12, Frieren' })).toHaveAttribute('aria-pressed', 'true')
    expect(volet).toHaveTextContent('1 choisi')
    await userEvent.click(within(volet).getByRole('button', { name: 'Je l’ai' }))
    await waitFor(() => expect(api.acquireElement).toHaveBeenCalledWith('frieren', 'volume-12'))
    expect(api.acquireElement).toHaveBeenCalledTimes(1)
  })

  it('puts a volume out in the last weeks first, with its date', async () => {
    const hier = new Date(Date.now() - 86_400_000)
    const iso = `${hier.getFullYear()}-${String(hier.getMonth() + 1).padStart(2, '0')}-${String(hier.getDate()).padStart(2, '0')}`
    api.listToBuy.mockResolvedValue([{ ...FRIEREN, elements: [{ ...FRIEREN.elements[0], releaseDate: iso }] }])
    afficher()

    expect(await screen.findByText(/^sorti le \d+ \p{L}+$/u)).toBeInTheDocument()
  })

  it('says what the missing volumes cost, and nothing when no price is known', async () => {
    analyse.getNearCompleteSuggestions.mockResolvedValue([
      {
        entityId: 'frieren', seriesTitle: 'Frieren', editionName: 'Ki-oon', ownedCount: 10, totalVolumes: 12, missingCount: 2,
        missingVolumeNumbers: [11, 12], cataloguedMissingVolumeNumbers: [], estimatedCostToComplete: 15.9, costToCompleteBasis: 'OBSERVED_MARKET',
      },
    ])
    afficher()
    expect(await screen.findByText(/^puis 1 autre/)).toHaveTextContent(/^puis 1 autre · ≈ 15,90\s€ \(marché\)$/)
    expect(screen.queryByText(/prix \?/)).not.toBeInTheDocument()
  })

  it('chooses volumes, then "Je les ai" takes them at once, and "Annuler" undoes all', async () => {
    let repondre: (valeur: unknown) => void = () => {}
    api.listToBuy.mockResolvedValue([{ ...FRIEREN, elements: [FRIEREN.elements[0], { ...FRIEREN.elements[1], state: 'WANTED' }] }])
    api.acquireElement
      .mockResolvedValueOnce({ ownershipId: 'o1', entityId: 'frieren', variantId: null, wishRemoved: false })
      .mockReturnValueOnce(new Promise((r) => (repondre = r)))
    possessions.deleteOwnership.mockResolvedValue(undefined)
    envies.addToWishlist.mockResolvedValue({})
    afficher()

    // Choosing does nothing yet (A-22): the gesture is at the bottom of the panel.
    await userEvent.click(await screen.findByRole('button', { name: /^Frieren/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Tout choisir' }))
    expect(api.acquireElement).not.toHaveBeenCalled()
    expect(screen.getByRole('dialog')).toHaveTextContent('2 choisis')

    await userEvent.click(screen.getByRole('button', { name: 'Je les ai' }))
    // Before the server answers, the series is gone, and its panel with it.
    await waitFor(() => expect(screen.queryByText('Frieren')).not.toBeInTheDocument())
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    repondre({ ownershipId: 'o2', entityId: 'frieren', variantId: null, wishRemoved: true })
    await waitFor(() => expect(messages.at(-1)?.texte).toBe('2 ajouts dans ta collection'))
    messages.at(-1)!.actions.find((a) => a.label === 'Annuler')!.onAction()
    await waitFor(() => expect(envies.addToWishlist).toHaveBeenCalledWith({ entityId: 'frieren' }))
    expect(possessions.deleteOwnership).toHaveBeenCalledWith('o1')
    expect(possessions.deleteOwnership).toHaveBeenCalledWith('o2')
  })

  it('registers two cards one after the other, reads the list again once, and says it once', async () => {
    const answers: (() => void)[] = []
    api.acquireElement.mockImplementation(
      (entityId: string) => new Promise((resolve) => answers.push(() => resolve({ ownershipId: `o-${entityId}`, entityId, variantId: null, wishRemoved: false }))),
    )
    afficher()
    await userEvent.click(await screen.findByRole('button', { name: 'J’ai le 11 de Frieren' }))
    // The keyboard stays on the card: its button now names the next volume.
    await waitFor(() => expect(screen.getByRole('button', { name: 'J’ai le 12 de Frieren' })).toHaveFocus())
    await userEvent.click(screen.getByRole('button', { name: 'Je l’ai : Catan : Marins' }))
    await waitFor(() => expect(screen.queryByText('Catan : Marins')).not.toBeInTheDocument())
    expect(api.acquireElement).toHaveBeenCalledTimes(1)

    const reads = api.listToBuy.mock.calls.length
    answers[0]()
    await waitFor(() => expect(api.acquireElement).toHaveBeenCalledTimes(2))
    expect(api.listToBuy.mock.calls.length).toBe(reads)
    expect(messages).toHaveLength(0)

    answers[1]()
    await waitFor(() => expect(messages.at(-1)?.texte).toBe('2 ajouts dans ta collection'))
    expect(messages).toHaveLength(1)
    messages[0].actions.find((a) => a.label === 'Annuler')!.onAction()
    await waitFor(() => expect(possessions.deleteOwnership).toHaveBeenCalledWith('o-catan'))
    expect(possessions.deleteOwnership).toHaveBeenCalledWith('o-frieren')
  })

  it('keeps what was not added chosen when the server refuses one', async () => {
    api.acquireElement.mockImplementation(() => new Promise((_, reject) => setTimeout(() => reject(new Error('non')), 50)))
    afficher()
    await userEvent.click(await screen.findByRole('button', { name: /^Frieren/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Tome 11, Frieren' }))
    await userEvent.click(screen.getByRole('button', { name: 'Je l’ai' }))

    await waitFor(() => expect(messages.at(-1)?.texte).toMatch(/^Impossible d'ajouter/))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Tome 11, Frieren' })).toHaveAttribute('aria-pressed', 'true'))
  })

  it('asks no price after "Je l’ai": the server notes the one it knows', async () => {
    api.acquireElement.mockResolvedValue({ ownershipId: 'o1', entityId: 'catan', variantId: null, wishRemoved: true })
    afficher()

    await userEvent.click(await screen.findByRole('button', { name: 'Je l’ai : Catan : Marins' }))
    await waitFor(() => expect(messages.at(-1)?.texte).toBe('Catan : Marins : dans ta collection'))
    expect(messages.at(-1)!.actions.map((a) => a.label)).toEqual(['Annuler'])
  })

  it('pauses a series from its "…" menu, and "Annuler" brings it back', async () => {
    oeuvres.setCollectorStatus.mockResolvedValue({})
    afficher()

    await userEvent.click(await screen.findByRole('button', { name: 'Autres choix pour Frieren' }))
    const menu = screen.getByRole('menu', { name: 'Autres choix pour Frieren' })
    expect(within(menu).getAllByRole('menuitem').map((m) => m.textContent)).toEqual([
      'Pas ce tome',
      'Mettre en pause',
      'Ne plus suivre',
      'Chercher sur Vinted',
      'Chercher sur Leboncoin',
    ])
    await userEvent.click(within(menu).getByRole('menuitem', { name: /Mettre en pause/ }))
    await waitFor(() => expect(oeuvres.setCollectorStatus).toHaveBeenCalledWith('frieren', 'PAUSED'))
    await waitFor(() => expect(messages.at(-1)?.texte).toBe('Frieren en pause'))
    act(() => messages.at(-1)!.actions[0].onAction())
    await waitFor(() => expect(oeuvres.setCollectorStatus).toHaveBeenCalledWith('frieren', 'ONGOING'))
  })

  it('searches the next volume second-hand on a site, ready-filled, and a whole work by its title', async () => {
    afficher()

    await userEvent.click(await screen.findByRole('button', { name: 'Autres choix pour Frieren' }))
    expect(screen.getByRole('menuitem', { name: 'Chercher sur Vinted' })).toHaveAttribute(
      'href',
      'https://www.vinted.fr/catalog?search_text=Frieren%20tome%2011',
    )
    await userEvent.keyboard('{Escape}')
    await userEvent.click(screen.getByRole('button', { name: 'Autres choix pour Catan : Marins' }))
    expect(screen.getByRole('menuitem', { name: 'Chercher sur Leboncoin' })).toHaveAttribute(
      'href',
      'https://www.leboncoin.fr/recherche?text=Catan%20%3A%20Marins',
    )
  })

  it('removes every wish on a work from its menu, and puts the same ones back on "Annuler"', async () => {
    envies.listWishlist.mockResolvedValue([
      { id: 'w1', entityId: 'catan', variantId: 'marins', addedAt: '2026-11-01' },
      { id: 'w2', entityId: 'autre', variantId: null, addedAt: '2026-11-01' },
    ])
    envies.removeFromWishlist.mockResolvedValue(undefined)
    envies.addToWishlist.mockResolvedValue({})
    afficher()

    await userEvent.click(await screen.findByRole('button', { name: 'Autres choix pour Catan : Marins' }))
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Autres choix pour Catan : Marins' })).toHaveFocus()

    await userEvent.click(screen.getByRole('button', { name: 'Autres choix pour Catan : Marins' }))
    await userEvent.click(screen.getByRole('menuitem', { name: /Retirer de mes envies/ }))
    await waitFor(() => expect(messages.at(-1)?.texte).toBe('Catan : Marins : retiré de tes envies'))
    expect(envies.removeFromWishlist).toHaveBeenCalledTimes(1)
    expect(envies.removeFromWishlist).toHaveBeenCalledWith('w1')
    act(() => messages.at(-1)!.actions[0].onAction())
    await waitFor(() => expect(envies.addToWishlist).toHaveBeenCalledWith({ entityId: 'catan', variantId: 'marins' }))
  })

  it('puts back the other wishes when one of them is refused', async () => {
    envies.listWishlist.mockResolvedValue([
      { id: 'w1', entityId: 'catan', variantId: null, addedAt: '2026-11-01' },
      { id: 'w2', entityId: 'catan', variantId: 'marins', addedAt: '2026-11-01' },
    ])
    envies.removeFromWishlist.mockResolvedValue(undefined)
    envies.addToWishlist.mockRejectedValueOnce(new Error('Tu l’as déjà')).mockResolvedValue({})
    afficher()

    await userEvent.click(await screen.findByRole('button', { name: 'Autres choix pour Catan : Marins' }))
    await userEvent.click(screen.getByRole('menuitem', { name: /Retirer de mes envies/ }))
    await waitFor(() => expect(messages.at(-1)?.texte).toBe('Catan : Marins : retiré de tes envies'))
    act(() => messages.at(-1)!.actions[0].onAction())

    await waitFor(() => expect(envies.addToWishlist).toHaveBeenCalledWith({ entityId: 'catan', variantId: 'marins' }))
    await waitFor(() => expect(messages.at(-1)?.texte).toBe('Impossible d\'annuler : Tu l’as déjà'))
  })

  it('sets a volume aside with "Pas ce tome", and takes it back from its type', async () => {
    oeuvres.excludeElement.mockResolvedValue(undefined)
    oeuvres.includeElement.mockResolvedValue(undefined)
    oeuvres.listWorks.mockResolvedValue([
      { entityId: 'frieren', entityTypeId: 'manga', title: 'Frieren', collectorStatus: 'ONGOING', ownedCount: 10, totalCount: 12, missingCount: 2 },
    ])
    afficher()

    await userEvent.click(await screen.findByRole('button', { name: 'Autres choix pour Frieren' }))
    await userEvent.click(screen.getByRole('menuitem', { name: /Pas ce tome/ }))
    const dialogue = screen.getByRole('dialog', { name: 'Pas ce tome : Frieren' })
    // Nothing is set aside by default.
    expect(within(dialogue).getByRole('button', { name: 'Écarter' })).toBeDisabled()
    await userEvent.click(within(dialogue).getByRole('checkbox', { name: 'Tome 12' }))
    await userEvent.click(within(dialogue).getByRole('button', { name: 'Écarter' }))
    await waitFor(() => expect(oeuvres.excludeElement).toHaveBeenCalledWith('frieren', 'volume-12'))
    expect(oeuvres.excludeElement).toHaveBeenCalledTimes(1)
    await waitFor(() => expect(messages.at(-1)?.texte).toBe('Frieren : 1 écarté'))

    // Read again from the server: it is now folded under its type.
    oeuvres.listExclusions.mockResolvedValue([{ entityId: 'frieren', elementKey: 'volume-12', label: 'Tome 12' }])
    act(() => messages.at(-1)!.actions[0].onAction())
    await waitFor(() => expect(oeuvres.includeElement).toHaveBeenCalledWith('frieren', 'volume-12'))
    await userEvent.click(await screen.findByText('Écarté · 1'))
    await userEvent.click(screen.getByRole('button', { name: 'Je reprends Frieren, Tome 12' }))
    await waitFor(() => expect(oeuvres.includeElement).toHaveBeenCalledTimes(2))
  })

  it('offers to set aside what is missing, not a wish: removing it is its own gesture', async () => {
    api.listToBuy.mockResolvedValue([{ ...FRIEREN, elements: [FRIEREN.elements[0], { ...FRIEREN.elements[1], state: 'WANTED' }] }])
    afficher()
    await userEvent.click(await screen.findByRole('button', { name: 'Autres choix pour Frieren' }))
    await userEvent.click(screen.getByRole('menuitem', { name: /Pas ce tome/ }))

    const dialogue = screen.getByRole('dialog', { name: 'Pas ce tome : Frieren' })
    expect(within(dialogue).getAllByRole('checkbox')).toHaveLength(1)
    expect(within(dialogue).getByRole('checkbox', { name: 'Tome 11' })).toBeInTheDocument()
  })

  it('does not call an expansion a volume when setting it aside', async () => {
    const marins = { ...CATAN.elements[0], key: 'marins', label: 'Marins', state: 'MISSING' as const }
    api.listToBuy.mockResolvedValue([{ ...CATAN, title: 'Catan', kind: 'COMPLETE', elements: [marins] }])
    afficher()

    await userEvent.click(await screen.findByRole('button', { name: 'Autres choix pour Catan' }))
    await userEvent.click(screen.getByRole('menuitem', { name: 'Pas celui-ci' }))
    expect(screen.getByRole('dialog', { name: 'Pas celui-ci : Catan' })).toBeInTheDocument()
  })

  it('closes the panel on Escape, back to its card', async () => {
    afficher()

    await userEvent.click(await screen.findByRole('button', { name: /^Frieren/ }))
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^Frieren/ })).toHaveFocus()
  })

  it('puts the line back and says why when the server refuses', async () => {
    api.acquireElement.mockRejectedValue(new Error('Tu as déjà « Catan : Marins »'))
    afficher()

    await userEvent.click(await screen.findByRole('button', { name: 'Je l’ai : Catan : Marins' }))
    await waitFor(() => expect(messages.at(-1)?.texte).toBe('Impossible d\'ajouter Catan : Marins : Tu as déjà « Catan : Marins »'))
    expect(await screen.findByText('Catan : Marins')).toBeInTheDocument()
  })

  it('gives a guest nothing to register', async () => {
    auth.estInvite = true
    afficher()

    expect(await screen.findByText('Catan : Marins')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^(J’ai|Je l’ai|Autres choix)/ })).not.toBeInTheDocument()
  })

  it('folds the paused series at the bottom, and "Je reprends" brings one back', async () => {
    oeuvres.listWorks.mockResolvedValue([
      { entityId: 'opm', title: 'One Punch Man', coverImageUrl: null, collectorStatus: 'PAUSED', ownedCount: 20, totalCount: 30, missingCount: 10 },
    ])
    oeuvres.setCollectorStatus.mockResolvedValue({})
    afficher()

    expect(await screen.findByText('En pause · 1 série')).toBeInTheDocument()
    await userEvent.click(screen.getByText('En pause · 1 série'))
    await userEvent.click(screen.getByRole('button', { name: 'Je reprends One Punch Man' }))
    await waitFor(() => expect(oeuvres.setCollectorStatus).toHaveBeenCalledWith('opm', 'ONGOING'))
    await waitFor(() => expect(messages.at(-1)?.texte).toBe('Tu continues One Punch Man'))

    // The undo hands its failure to the message, which says it.
    oeuvres.setCollectorStatus.mockRejectedValue(new Error('Serveur injoignable'))
    await expect(messages.at(-1)!.actions[0].onAction()).rejects.toThrow('Serveur injoignable')
  })

  it('never says there is nothing to buy while the list loads or when it fails', async () => {
    let refuse: (error: Error) => void = () => {}
    api.listToBuy.mockReturnValue(new Promise((_ok, no) => { refuse = no }))
    afficher()
    expect(await screen.findByRole('heading', { level: 1, name: 'Mes manques' })).toBeInTheDocument()
    expect(screen.queryByText(/^Rien/)).not.toBeInTheDocument()

    await act(async () => refuse(new Error('Serveur injoignable')))
    expect(await screen.findByText('Serveur injoignable')).toBeInTheDocument()
    expect(screen.queryByText(/^Rien/)).not.toBeInTheDocument()
  })

  it('says when there is nothing to buy and nothing bought', async () => {
    api.listToBuy.mockResolvedValue([])
    api.fetchCollectionSpending.mockResolvedValue({ spent: 0, pricedCount: 0, unpricedCount: 4 })
    valeurs.getCollectionValue.mockResolvedValue({
      totalKnownValue: 0, pricedOwnershipCount: 0, totalActiveOwnershipCount: 4, usedKnownValue: 0, usedPricedCount: 0, byType: [],
    })
    afficher()

    expect(await screen.findByText('Rien à acheter pour l’instant.')).toBeInTheDocument()
    // A zero is never written in large type (A-28): the slot holds a word.
    expect(screen.getByText('Rien')).toBeInTheDocument()
    // No known value either: a dash, never "0,00 €".
    await waitFor(() => expect(screen.getByRole('region', { name: 'Ta collection' })).toHaveTextContent('— en occasion'))
    expect(screen.queryByText(/0,00/)).not.toBeInTheDocument()
  })

  it('opens the listing analysis in a side panel and closes it', async () => {
    afficher()

    await userEvent.click((await screen.findAllByRole('link', { name: /^Analyser une annonce/ }))[0])
    expect(await screen.findByRole('dialog', { name: 'Analyser une annonce' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Fermer l’analyse' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })
})
